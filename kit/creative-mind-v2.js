/* Prometheus Knowledge, Family, Wellness, Creative & AI Floor pure engines (Milestone 6).
   Zero hardcoded dollar symbols or emails (enforced by tools/guard/money.mjs). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PK_CREATIVE_MIND = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /** Picks dormant ideas older than minAgeDays (or falls back to oldest items) for spaced resurfacing. */
  function resurfaceDormantGems(items, todayIso = "2026-11-29", minAgeDays = 60) {
    const rows = (Array.isArray(items) ? items : []).filter((x) => x && (x.title || x.text));
    if (!rows.length) return [];
    const t0 = new Date(todayIso + "T12:00:00").getTime();
    const withAge = rows.map((x) => {
      const ds = String(x.updatedAt || x.createdAt || x.at || x.date || "2026-01-01").slice(0, 10);
      const ageDays = Math.max(0, Math.round((t0 - new Date(ds + "T12:00:00").getTime()) / 864e5));
      return { item: x, ageDays };
    });
    const old = withAge.filter((r) => r.ageDays >= minAgeDays).sort((a, b) => b.ageDays - a.ageDays);
    return (old.length ? old : withAge.sort((a, b) => b.ageDays - a.ageDays)).slice(0, 5);
  }

  /** Computes Brier Score = mean((p - outcome)^2) over resolved predictions (0.00 = perfect, 0.25 = coin-flip). */
  function brierCalibrationScore(predictions) {
    const resolved = (Array.isArray(predictions) ? predictions : []).filter(
      (p) => p && (p.outcome === 0 || p.outcome === 1 || typeof p.outcome === "boolean")
    );
    if (!resolved.length) return { resolvedCount: 0, brier: null, tier: "unscored" };
    let sqSum = 0;
    for (const p of resolved) {
      const prob = Math.max(0, Math.min(1, Number(p.probPct != null ? p.probPct / 100 : p.prob) || 0.5));
      const out = p.outcome === true || p.outcome === 1 ? 1 : 0;
      sqSum += (prob - out) * (prob - out);
    }
    const brier = +(sqSum / resolved.length).toFixed(4);
    const tier = brier <= 0.12 ? "superforecaster" : brier <= 0.20 ? "calibrated" : brier <= 0.25 ? "baseline" : "overconfident";
    return { resolvedCount: resolved.length, brier, tier };
  }

  /** Extracts [[Wiki Backlinks]] across Mythos scenes, characters, and motifs. */
  function extractWikiBacklinks(entries) {
    const index = {};
    const re = /\[\[([^\]]+)\]\]/g;
    for (const e of Array.isArray(entries) ? entries : []) {
      const body = String((e && (e.text || e.note || e.body)) || "");
      const from = String((e && (e.title || e.name || e.key)) || "Untitled");
      let m;
      while ((m = re.exec(body)) !== null) {
        const target = m[1].trim();
        if (!target) continue;
        if (!index[target]) index[target] = [];
        if (!index[target].includes(from)) index[target].push(from);
      }
    }
    return index;
  }

  /** Maps a root + chord quality onto playable 6-string standard-tuning (EADGBE) fret positions (0..5). */
  const CHORD_SHAPES = {
    C: [-1, 3, 2, 0, 1, 0],
    Cmaj7: [-1, 3, 2, 0, 0, 0],
    Am: [-1, 0, 2, 2, 1, 0],
    Am7: [-1, 0, 2, 0, 1, 0],
    Dm7: [-1, -1, 0, 2, 1, 1],
    G7: [3, 2, 0, 0, 0, 1],
    Em7: [0, 2, 2, 0, 3, 0],
    Fmaj7: [1, 3, 3, 2, 1, 0],
  };
  const OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

  function guitarVoicingFor(chordName = "Cmaj7") {
    const shape = CHORD_SHAPES[chordName] || CHORD_SHAPES.Cmaj7;
    const midi = shape.map((fret, i) => (fret >= 0 ? OPEN_MIDI[i] + fret : null)).filter((n) => n !== null);
    const freqs = midi.map((m) => +(440 * Math.pow(2, (m - 69) / 12)).toFixed(2));
    return { chord: chordName, frets: shape, midi, freqs };
  }

  /** 16-step 3-2 Son/Bossa Clave pattern and progressive +BPM step ladder. */
  const SON_CLAVE_3_2 = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0];
  function bpmStepLadder(currentBpm = 76, targetBpm = 108, step = 4) {
    const cur = Math.max(30, Math.min(260, Math.round(+currentBpm || 76)));
    const tgt = Math.max(cur, Math.min(260, Math.round(+targetBpm || 108)));
    const st = Math.max(1, Math.round(+step || 4));
    const rungs = [];
    for (let b = cur; b < tgt; b += st) rungs.push(b);
    rungs.push(tgt);
    return rungs;
  }

  /** Browser-side AI delivery validator (checks JSON/JSONL syntax, citation URLs/quotes, and placeholder words). */
  function validateDeliveryPayload(rawText) {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) return { ok: false, rowCount: 0, citedCount: 0, issues: ["Empty payload"] };
    let rows = [];
    const issues = [];
    try {
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        const parsed = JSON.parse(trimmed);
        rows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.rows || parsed.items) ? (parsed.rows || parsed.items) : [parsed]);
      } else {
        rows = trimmed.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
      }
    } catch (err) {
      return { ok: false, rowCount: 0, citedCount: 0, issues: ["JSON parse error: " + err.message] };
    }

    if (/\b(TODO|TBD|lorem ipsum|example\.com|placeholder)\b/i.test(trimmed)) {
      issues.push("Contains banned placeholder token (TODO / TBD / example.com / lorem ipsum)");
    }
    let citedCount = 0;
    rows.forEach((r, idx) => {
      if (!r || typeof r !== "object") { issues.push(`Row ${idx + 1} is not an object`); return; }
      const hasUrl = Boolean(r.url || r.source_url || r.docs_url || r.pu);
      const hasQuote = Boolean(r.quote || r.source_quote || r.means || r.checks || r.fact);
      if (hasUrl && hasQuote) citedCount++;
    });
    if (rows.length > 0 && citedCount === 0) {
      issues.push("Zero rows include both a source URL and a supporting quote/fact field");
    }
    return { ok: issues.length === 0, rowCount: rows.length, citedCount, issues };
  }

  /** Mountain hydration target (0.5 oz/lb baseline + workout sweat + 4,000+ ft dry-altitude respiratory loss). */
  function mountainHydrationTarget({ weightLb = 180, workoutMin = 45, elevationFt = 4632 } = {}) {
    const baseOz = Math.max(40, Math.round((Number(weightLb) || 170) * 0.5));
    const workOz = Math.round((Math.max(0, Number(workoutMin) || 0) / 30) * 12);
    const altOz = Number(elevationFt) >= 4000 ? 16 : 0;
    const totalOz = baseOz + workOz + altOz;
    return { baseOz, workOz, altOz, totalOz, liters: +(totalOz * 0.0295735).toFixed(2) };
  }

  return {
    resurfaceDormantGems,
    brierCalibrationScore,
    extractWikiBacklinks,
    CHORD_SHAPES,
    guitarVoicingFor,
    SON_CLAVE_3_2,
    bpmStepLadder,
    validateDeliveryPayload,
    mountainHydrationTarget,
  };
});

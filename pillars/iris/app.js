/* Iris · Atelier (V4.2): the comparison bench. Two versions of a picture at the same zoom and pan, a wipe, a flip and a
   difference view; each version's provenance (read from the file: name, type, size, pixels, SHA-256; and what the owner adds:
   the tool or model, the prompt or source, the author, a note); and a decision (keep A, B, both or neither, and why) that is
   recorded on this device and exported as a file. The pictures are read in memory and never stored; a decision names them by
   fingerprint, and "Check the files" confirms later that two files are the ones it names. Room actions: #compare, #decisions, #open. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const B = window.IRIS_BENCH;
  const S = store("iris"), app = $("#app");
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); };
  const CHOICE = { a: "Kept A", b: "Kept B", both: "Kept both", neither: "Kept neither" };
  const MODE = { wipe: "Wipe", flip: "Flip", difference: "Difference" };

  async function sha256(buf) {
    if (!crypto.subtle) throw Error("This page needs a secure address (https) to fingerprint files.");
    return [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function thumb(img) {
    try {
      const c = document.createElement("canvas"), k = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.72);
    } catch (_) { return ""; }
  }

  /* ---------- the two versions ---------- */
  const slot = { a: null, b: null };   /* { url, img, prov, thumb } */
  let mode = "wipe", wipe = 0.5, showB = false, view = { z: 1, x: 0, y: 0, bw: 1, bh: 1 }, viewed = new Set(), choice = null;
  async function load(which, file) {
    const why = B.accept(file.name, file.type, file.size);
    if (why) { toast(why); return; }
    const buf = await file.arrayBuffer();
    const sha = await sha256(buf);
    const url = URL.createObjectURL(new Blob([buf], { type: file.type }));
    const img = new Image();
    img.decoding = "async"; img.alt = `Version ${which.toUpperCase()}: ${file.name}`;
    try { img.src = url; await img.decode(); } catch (_) { URL.revokeObjectURL(url); toast("That picture couldn't be read."); return; }
    if (slot[which]) URL.revokeObjectURL(slot[which].url);
    const kept = slot[which] && slot[which].prov ? slot[which].prov : {};
    slot[which] = { url, img, thumb: thumb(img), prov: { name: file.name, type: file.type, bytes: file.size, width: img.naturalWidth, height: img.naturalHeight, sha,
      modified: file.lastModified ? new Date(file.lastModified).toISOString() : undefined, tool: kept.tool, source: kept.source, author: kept.author, note: kept.note } };
    viewed = new Set(); choice = null;
    paintBench();
    if (pendingCheck) runCheck();
  }
  const picker = h("input", { type: "file", accept: B.TYPES.join(","), hidden: true, "aria-hidden": "true" });
  document.body.append(picker);
  let pickFor = "a";
  picker.addEventListener("change", () => { const f = picker.files[0]; picker.value = ""; if (f) load(pickFor, f).catch((e) => toast(e.message || "That file couldn't be read.")); });
  const choose = (which) => { pickFor = which; picker.click(); };

  /* ---------- tabs ---------- */
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Iris">
      <button class="tab" type="button" role="tab" data-tab="bench" aria-selected="true">The bench</button>
      <button class="tab" type="button" role="tab" data-tab="decisions" aria-selected="false">Decisions</button>
    </div>
    <section id="ir-bench" class="ir-pane" role="tabpanel" aria-label="The bench"></section>
    <section id="ir-decisions" class="ir-pane" role="tabpanel" aria-label="Decisions" hidden></section>`;
  let tab = "bench";
  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#ir-bench").hidden = next !== "bench"; $("#ir-decisions").hidden = next !== "decisions";
    if (next === "decisions") paintDecisions(); else paintBench();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { switchTab(b.dataset.tab); history.replaceState(null, "", b.dataset.tab === "bench" ? location.pathname + location.search : "#decisions"); }));

  /* ---------- the bench ---------- */
  const bench = $("#ir-bench");
  bench.innerHTML = `
    <div class="glass ir-slots">
      <label class="f wide ir-title">What is being compared<input id="ir-title" maxlength="160" placeholder="The harbour at dusk, two renders"></label>
      <div class="ir-pair">${["a", "b"].map((w) => `
        <section class="ir-slot" data-slot="${w}" aria-label="Version ${w.toUpperCase()}">
          <div class="ir-slothead"><b class="ir-tag">${w.toUpperCase()}</b><span class="ir-thumb" aria-hidden="true"></span>
            <button class="btn small" type="button" data-open="${w}" id="ir-open-${w}">Open version ${w.toUpperCase()}</button></div>
          <p class="ir-facts fine"></p>
          <details class="ir-prov"><summary>Where it came from</summary>
            <label class="f wide">Tool or model<input data-prov="tool" maxlength="300" placeholder="Camera, editor or model"></label>
            <label class="f wide">Prompt or source<textarea class="ta" data-prov="source" rows="2" maxlength="2000" placeholder="The prompt, the original or where it was found"></textarea></label>
            <label class="f wide">Author<input data-prov="author" maxlength="300"></label>
            <label class="f wide">Note<textarea class="ta" data-prov="note" rows="2" maxlength="2000"></textarea></label>
          </details>
        </section>`).join("")}</div>
    </div>
    <div class="ir-tools" role="toolbar" aria-label="How to compare">
      <div class="ir-modes" role="radiogroup" aria-label="View">${Object.entries(MODE).map(([k, v]) => `<button class="btn quiet small" type="button" role="radio" data-mode="${k}">${v}</button>`).join("")}</div>
      <div class="ir-zoom"><button class="btn quiet small" type="button" data-z="out" aria-label="Zoom out">−</button><output class="ir-zval" aria-live="polite">1×</output><button class="btn quiet small" type="button" data-z="in" aria-label="Zoom in">+</button><button class="btn quiet small" type="button" data-z="fit">Fit</button></div>
    </div>
    <div class="ir-stage" tabindex="0" role="group" aria-roledescription="comparison" aria-label="The two versions. Arrow keys move the wipe, plus and minus zoom, F flips, D shows the difference, 0 fits.">
      <div class="ir-layer ir-la"><div class="ir-plane"></div></div>
      <div class="ir-layer ir-lb"><div class="ir-plane"></div></div>
      <div class="ir-handle" aria-hidden="true"><span></span></div>
      <p class="ir-badge" aria-live="polite"></p>
      <p class="ir-empty">Open version A and version B to put them side by side in one frame.</p>
    </div>
    <p class="ir-about fine" aria-live="polite"></p>
    <form class="glass ir-decide" novalidate>
      <fieldset><legend>Which one is kept?</legend>
        ${["a", "b", "both", "neither"].map((k) => `<label class="ir-choice"><input type="radio" name="choice" value="${k}"> ${CHOICE[k].replace("Kept", "Keep")}</label>`).join("")}
      </fieldset>
      <label class="f wide">Why<textarea class="ta" name="reason" rows="3" maxlength="2000" placeholder="What in the picture decided it"></textarea></label>
      <div class="ir-acts"><button class="btn" type="submit" name="go" value="keep">Record the decision</button><button class="btn quiet" type="submit" name="go" value="export">Record and export</button></div>
      <p class="ir-err" role="alert"></p>
    </form>`;
  const stage = bench.querySelector(".ir-stage"), la = bench.querySelector(".ir-la"), lb = bench.querySelector(".ir-lb"), handle = bench.querySelector(".ir-handle");
  bench.addEventListener("click", (e) => {
    const o = e.target.closest("[data-open]"); if (o) { choose(o.dataset.open); return; }
    const m = e.target.closest("[data-mode]"); if (m) { setMode(m.dataset.mode); return; }
    const z = e.target.closest("[data-z]"); if (z) { const c = [view.bw / 2, view.bh / 2]; view = z.dataset.z === "fit" ? { ...view, z: 1, x: 0, y: 0 } : B.zoomAt(view, z.dataset.z === "in" ? 1.5 : 1 / 1.5, c[0], c[1]); drawView(); }
  });
  bench.addEventListener("input", (e) => {
    const p = e.target.closest("[data-prov]"); if (!p) return;
    const w = p.closest("[data-slot]").dataset.slot; if (slot[w]) slot[w].prov[p.dataset.prov] = p.value;
  });
  function setMode(m) { mode = m; showB = false; viewed.add(m); drawLayers(); bench.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === mode))); }
  function paintBench() {
    for (const w of ["a", "b"]) {
      const s = slot[w], el = bench.querySelector(`[data-slot="${w}"]`);
      el.querySelector(".ir-facts").textContent = s ? `${s.prov.name} · ${s.prov.width} × ${s.prov.height} · ${(s.prov.bytes / 1024).toFixed(0)} KB · ${s.prov.sha.slice(0, 12)}…` : "Not open yet.";
      el.querySelector(".ir-thumb").style.backgroundImage = s && s.thumb ? `url(${s.thumb})` : "";
      el.querySelector("[data-open]").textContent = s ? `Change version ${w.toUpperCase()}` : `Open version ${w.toUpperCase()}`;
      for (const f of el.querySelectorAll("[data-prov]")) f.value = s && s.prov[f.dataset.prov] ? s.prov[f.dataset.prov] : "";
      const plane = (w === "a" ? la : lb).querySelector(".ir-plane");
      plane.replaceChildren(...(s ? [s.img] : []));
    }
    const t = $("#ir-title"); if (!t.value && slot.a) t.value = slot.a.prov.name.replace(/\.[a-z0-9]+$/i, "");
    const both = slot.a && slot.b;
    stage.classList.toggle("ir-ready", !!both);
    bench.querySelector(".ir-empty").hidden = !!(slot.a || slot.b);
    bench.querySelector(".ir-about").textContent = both ? B.describe(slot.a.prov, slot.b.prov) : "";
    bench.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.mode === mode)));
    measure(); drawLayers();
  }
  /* layout: each picture fitted inside the frame; both share one zoom and pan, so the same place lies under the same point */
  function measure() {
    const r = stage.getBoundingClientRect();
    view = B.clampView({ ...view, bw: r.width || 1, bh: r.height || 1 }, r.width || 1, r.height || 1);
    for (const w of ["a", "b"]) {
      const s = slot[w]; if (!s) continue;
      const f = B.fit(view.bw, view.bh, s.prov.width, s.prov.height);
      Object.assign(s.img.style, { left: f.x + "px", top: f.y + "px", width: f.w + "px", height: f.h + "px" });
    }
    drawView();
  }
  function drawView() {
    for (const L of [la, lb]) L.querySelector(".ir-plane").style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.z})`;
    bench.querySelector(".ir-zval").textContent = (Math.round(view.z * 10) / 10) + "×";
  }
  function drawLayers() {
    const both = slot.a && slot.b;
    lb.style.clipPath = mode === "wipe" && both ? `inset(0 0 0 ${(wipe * 100).toFixed(2)}%)` : "none";
    lb.style.mixBlendMode = mode === "difference" ? "difference" : "normal";
    lb.hidden = !slot.b || (mode === "flip" && !showB);
    la.hidden = !slot.a || (mode === "flip" && showB && !!slot.b);
    handle.hidden = !(mode === "wipe" && both);
    handle.style.left = (wipe * 100).toFixed(2) + "%";
    const badge = bench.querySelector(".ir-badge");
    badge.textContent = !both ? "" : mode === "wipe" ? `A ◂ ${Math.round(wipe * 100)}% ▸ B` : mode === "flip" ? (showB ? "Showing B · tap or Space for A" : "Showing A · tap or Space for B") : "Difference: what is the same goes dark";
  }
  new ResizeObserver(() => measure()).observe(stage);

  /* ---------- pointer and keyboard on the frame ---------- */
  const pts = new Map(); let drag = null, pinch = null;
  stage.addEventListener("pointerdown", (e) => {
    if (!slot.a && !slot.b) return;
    stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left;
    if (pts.size === 2) { const [p, q] = [...pts.values()]; pinch = { d: Math.hypot(p[0] - q[0], p[1] - q[1]), v: { ...view } }; drag = null; return; }
    drag = mode === "wipe" && slot.a && slot.b && Math.abs(x - wipe * r.width) < 28 ? { kind: "wipe" } : { kind: "pan", x0: e.clientX, y0: e.clientY, v: { ...view }, moved: 0 };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = stage.getBoundingClientRect();
    if (pinch && pts.size === 2) {
      const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), cx = (p[0] + q[0]) / 2 - r.left, cy = (p[1] + q[1]) / 2 - r.top;
      view = B.zoomAt(pinch.v, d / pinch.d, cx, cy); drawView(); return;
    }
    if (!drag) return;
    if (drag.kind === "wipe") { wipe = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); drawLayers(); viewed.add("wipe"); return; }
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0));
    view = B.clampView({ ...drag.v, x: drag.v.x + e.clientX - drag.x0, y: drag.v.y + e.clientY - drag.y0 }, view.bw, view.bh); drawView();
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (drag && drag.kind === "pan" && drag.moved < 6 && mode === "flip") { showB = !showB; drawLayers(); }
    if (!pts.size) drag = null;
  };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", (e) => { if (!slot.a && !slot.b) return; e.preventDefault(); const r = stage.getBoundingClientRect(); view = B.zoomAt(view, e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); drawView(); }, { passive: false });
  stage.addEventListener("keydown", (e) => {
    const c = [view.bw / 2, view.bh / 2];
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { if (mode !== "wipe") return; e.preventDefault(); wipe = Math.max(0, Math.min(1, wipe + (e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 0.1 : 0.02))); viewed.add("wipe"); drawLayers(); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); view = B.zoomAt(view, 1.5, c[0], c[1]); drawView(); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); view = B.zoomAt(view, 1 / 1.5, c[0], c[1]); drawView(); }
    else if (e.key === "0") { view = { ...view, z: 1, x: 0, y: 0 }; drawView(); }
    else if (e.key === "f" || e.key === "F") setMode("flip");
    else if (e.key === "d" || e.key === "D") setMode("difference");
    else if (e.key === "w" || e.key === "W") setMode("wipe");
    else if (e.key === " " && mode === "flip") { e.preventDefault(); showB = !showB; drawLayers(); }
  });

  /* ---------- the decision ---------- */
  const form = bench.querySelector(".ir-decide");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const go = e.submitter ? e.submitter.value : "keep", err = form.querySelector(".ir-err");
    viewed.add(mode);
    const r = B.decide({ id: "d-" + Date.now().toString(36), at: new Date().toISOString(), title: $("#ir-title").value, a: slot.a && slot.a.prov, b: slot.b && slot.b.prov,
      choice: (form.querySelector("input[name=choice]:checked") || {}).value, reason: form.reason.value, viewed: [...viewed] });
    if (r.error) { err.textContent = r.error; const bad = !slot.a || !slot.b ? bench.querySelector(`#ir-open-${!slot.a ? "a" : "b"}`) : !form.querySelector("input[name=choice]:checked") ? form.querySelector("input[name=choice]") : form.reason; bad.focus(); return; }
    err.textContent = "";
    const rec = { ...r.decision, thumbA: slot.a.thumb, thumbB: slot.b.thumb };
    S.set("decisions", S.list("decisions").concat(rec));
    if (go === "export") download(`iris-decision-${rec.title.replace(/[^\w-]+/g, "-").slice(0, 40) || "untitled"}.json`, { schema: "iris-decision/1", exported: new Date().toISOString(), decision: r.decision });
    form.reset();
    toast(`${CHOICE[rec.choice]}. The decision is recorded with both fingerprints.`);
  });
  function download(name, obj) {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" })), download: name });
    document.body.append(a); a.click(); a.remove();
  }

  /* ---------- decisions ---------- */
  let pendingCheck = null;
  function paintDecisions() {
    const box = $("#ir-decisions"), list = S.list("decisions").slice().reverse();
    if (!list.length) { box.replaceChildren(h("div.glass.ir-emptybox", null, h("h2.ir-h", null, "No decisions yet"), h("p.sub", null, "Compare two versions on the bench and record which one is kept and why. Each decision keeps both fingerprints, so the files can be checked later."))); return; }
    box.replaceChildren(h("ul.ir-dlist", null, ...list.map((d) => h("li.glass.ir-d", { "data-decision": d.id },
      h("div.ir-dthumbs", { "aria-hidden": "true" },
        h("span.ir-dth" + (d.choice === "a" || d.choice === "both" ? ".kept" : ""), { style: d.thumbA ? `background-image:url(${d.thumbA})` : "" }, "A"),
        h("span.ir-dth" + (d.choice === "b" || d.choice === "both" ? ".kept" : ""), { style: d.thumbB ? `background-image:url(${d.thumbB})` : "" }, "B")),
      h("div.ir-dmain", null,
        h("p.kicker", null, `${CHOICE[d.choice]} · ${when(d.at)}` + (d.viewed && d.viewed.length ? ` · seen in ${d.viewed.map((m) => MODE[m].toLowerCase()).join(", ")}` : "")),
        h("h3.ir-h", null, d.title),
        d.reason ? h("p.ir-why", null, d.reason) : null,
        h("details.ir-dprov", null, h("summary", null, "Provenance"),
          ...["a", "b"].map((w) => { const p = d[w]; return h("dl.ir-pl", null, h("dt", null, w.toUpperCase()), h("dd", null, `${p.name} · ${p.width} × ${p.height} · ${p.type}`),
            h("dt", null, "SHA-256"), h("dd", null, h("code", null, p.sha)), ...["tool", "source", "author", "note"].filter((k) => p[k]).flatMap((k) => [h("dt", null, { tool: "Tool", source: "Source", author: "Author", note: "Note" }[k]), h("dd", null, p[k])])); })),
        h("div.ir-acts", null,
          h("button.btn.quiet.small", { type: "button", onclick: () => startCheck(d) }, "Check the files"),
          h("button.btn.quiet.small", { type: "button", onclick: () => download(`iris-decision-${d.id}.json`, { schema: "iris-decision/1", exported: new Date().toISOString(), decision: strip(d) }) }, "Export"),
          h("button.btn.quiet.small", { type: "button", onclick: () => removeDecision(d) }, "Remove")),
        h("p.ir-check fine", { role: "status" }))))));
  }
  const strip = ({ thumbA, thumbB, ...d }) => d;
  function removeDecision(d) {
    const all = S.list("decisions"), at = all.findIndex((x) => x.id === d.id);
    S.set("decisions", all.filter((x) => x.id !== d.id)); paintDecisions();
    const t = h("div.ir-undo", { role: "status" }, h("span", null, "Decision removed."), h("button.btn.small", { type: "button", onclick: () => { const now = S.list("decisions"); now.splice(Math.min(at, now.length), 0, d); S.set("decisions", now); t.remove(); paintDecisions(); } }, "Undo"));
    document.body.append(t); setTimeout(() => t.remove(), 9000);
  }
  /* later: open the two files again; Iris says whether they are the ones the decision names */
  function startCheck(d) { pendingCheck = d; slot.a = slot.b = null; switchTab("bench"); history.replaceState(null, "", location.pathname + location.search); toast(`Open the two versions of “${d.title}” to check them.`); paintBench(); choose("a"); }
  function runCheck() {
    if (!pendingCheck || !slot.a || !slot.b) { if (pendingCheck && slot.a && !slot.b) toast("Now open version B."); return; }
    const c = B.check(pendingCheck, slot.a.prov, slot.b.prov), d = pendingCheck; pendingCheck = null;
    const msg = c.a && c.b ? `Both files are exactly the ones “${d.title}” names.` : c.swapped ? "These are the two files, opened the other way round." : `${c.a ? "A matches" : "A is a different file"}; ${c.b ? "B matches" : "B is a different file"} from the decision.`;
    bench.querySelector(".ir-about").textContent = msg + " " + B.describe(slot.a.prov, slot.b.prov);
    toast(msg);
  }

  /* ---------- export and import of every decision ---------- */
  $("#ir-export").addEventListener("click", () => { const l = S.list("decisions"); download(`iris-decisions-${new Date().toISOString().slice(0, 10)}.json`, B.envelope(l.map(strip))); toast(`Exported ${l.length} decision${l.length === 1 ? "" : "s"}.`); });
  $("#ir-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Iris decision file."); return; }
    const p = B.plan(S.list("decisions"), file);
    if (p.error) { toast(p.error); return; }
    if (!p.add.length) { toast("Every decision in that file is already here."); return; }
    if (!confirm(`Add ${p.add.length} decision${p.add.length === 1 ? "" : "s"}? The ${p.kept} already here are kept as they are.`)) return;
    S.set("decisions", S.list("decisions").concat(p.add)); paintDecisions(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving ---------- */
  function route() {
    if (location.hash === "#decisions") switchTab("decisions");
    else { switchTab("bench"); if (location.hash === "#open") { const b = $("#ir-open-a"); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); } else if (location.hash === "#compare") stage.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); }
  }
  window.addEventListener("hashchange", route);
  window.addEventListener("storage", (e) => { if (e.key === "prometheus.iris.decisions" && tab === "decisions") paintDecisions(); });
  window.IRIS = { slot, get view() { return view; }, get wipe() { return wipe; }, get mode() { return mode; }, load, bench: () => { switchTab("bench"); $("#ir-bench").scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); } };
  route();
})();

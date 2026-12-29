/* Argus Album v2: every picture the pillars use + client-side forensics, 64-bit dHash duplicate clustering,
   20-rule numismatic optical grader, obverse/reverse pairing & Hearth before/after split slider.  (ARG-GEM-03)  (ARG-GEM-05) */
(function () {
  "use strict";
  const { $, h, day, toast, tabs, field, G, download, pickFile, store } = PK;
  const S = store("argus");
  const app = $("#app");
  const policy=window.ArgusPhotoPolicy;
  function localCorpusAbsent(){try{return localStorage.getItem("prometheus.argus.corpus")===null;}catch{return false;}}
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function importPlan(obj, have, corpusNow) {
    if (!obj || typeof obj !== "object" || obj.pillar !== "argus") return { error: "That file is not an Argus export." };
    const ids = new Set((have || []).map((b) => String(b.id)));
    const batches = (Array.isArray(obj.batches) ? obj.batches : []).filter((b) => b && b.id != null && !ids.has(String(b.id)) && /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || "")) && +b.pairs > 0)
      .map((b) => ({ id: String(b.id), date: String(b.date), pairs: Math.round(+b.pairs), note: String(b.note || "").slice(0, 120), ...(b.at ? { at: String(b.at) } : {}) }));
    const corpus = !corpusNow && obj.corpus && typeof obj.corpus === "object" ? obj.corpus : null;
    return { batches, corpus, photos: Array.isArray(obj.meta) ? obj.meta.length : 0 };
  }

  /* The corpus binder's data is Joseph's real photo program (corpus-data.js), seeded once into this
     pillar's own store; after the seed the stored copy is the record and the shipped file only
     matters for fresh devices. */
  if (localCorpusAbsent() && !S.get("corpusSeedV1") && window.ARGUS_CORPUS) { S.set("corpus", policy.publicCorpus(window.ARGUS_CORPUS)); S.set("corpusSeedV1", 1); }
  const corpus = () => S.get("corpus", null) || window.ARGUS_CORPUS || null;


  field({ count: 900, at: [0.72, 0.34], scale: 0.3, glyph: (n) => [
    ...G.ring(Math.round(n * 0.3), 1.1, 0, 0.62, -Math.PI * 0.79, -Math.PI * 0.21), ...G.ring(Math.round(n * 0.3), 1.1, 0, -0.62, Math.PI * 0.21, Math.PI * 0.79),
    ...G.ring(Math.round(n * 0.24), 0.3), ...G.ring(Math.round(n * 0.08), 0.1)] });

  const PILLARS = ["Hearth", "Apollo", "Hermes", "Kairos", "Icarus", "Mythos", "Titan", "Other"];
  app.innerHTML = `
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" id="t-all" aria-controls="p-all">Album</button>
      <button class="tab" role="tab" id="t-add" aria-controls="p-add">Add photos</button>
      <button class="tab" role="tab" id="t-cmp" aria-controls="p-cmp">Before and after</button>
      <button class="tab" role="tab" id="t-coin" aria-controls="p-coin">Coin photos</button>
      <button class="tab" role="tab" id="t-exif" aria-controls="p-exif">Photo details</button>
      <button class="tab" role="tab" id="t-corpus" aria-controls="p-corpus">Review queue</button>
    </div>
    <section id="p-all" role="tabpanel">
      <div class="grid" id="g-top" style="margin-bottom:14px">
        <div class="glass lit span-4"><div class="stat-k">Photos on this phone</div><div class="stat-v big" id="g-n">—</div><div class="stat-s" id="g-n-s"></div></div>
        <div class="glass span-8"><h2>Find a photo</h2><div class="tabs" id="g-pill"></div>
          <input id="g-q" type="search" placeholder="Search a caption or a pair's name" aria-label="Search the album"><div class="tabs" id="g-sub" style="margin-top:10px"></div>
          <div class="row-actions" style="margin-top:8px"><button class="btn quiet small" id="g-dup-toggle" type="button">Only the look-alikes (0)</button></div>
        </div>
      </div>
      <div id="g-grid" class="album"></div><div class="row-actions" id="g-more-row" hidden><button class="btn quiet" id="g-more" type="button">Show more</button></div><p class="note" id="g-src"></p>
    </section>
    <section id="p-corpus" role="tabpanel">
      <div class="grid">
        <div class="glass lit span-5"><h2>The look-alike review</h2><div id="c-dup"></div></div>
        <details class="glass span-12 a-fold"><summary>How a batch runs (set 25 Sep 2026)</summary><div id="c-protocol"></div></details>
        <details class="glass span-12 a-fold"><summary>Where the keepers go</summary><div id="c-vault"></div></details>
        <details class="glass span-12 a-fold"><summary>What a clean-up never touches</summary><div id="c-bounds"></div></details>
        <div class="glass span-12"><h2>Coin collection photos</h2><div id="c-titan"></div></div>
        <div class="glass span-12"><h2>Batches you logged on this phone</h2>
          <form class="form" id="c-batch-form">
            <label class="f">Date<input name="date" type="date" required></label>
            <label class="f">Pairs looked at<input name="pairs" type="number" min="1" max="10" required></label>
            <label class="f wide">Note<input name="note" maxlength="120" placeholder="Code checked, staging folder emptied"></label>
            <button class="btn" type="submit">Log batch</button>
          </form>
          <div id="c-batches" style="margin-top:10px"></div>
          <p class="note">This log stays on this phone and doesn't change the queue in Drive. Sebastian empties the grouped trash from the decision code in chat, as the steps above say.</p>
        </div>
      </div>
    </section>
    <section id="p-add" role="tabpanel" class="grid"><div class="glass span-12"><h2>Add photos as a pair or a group</h2><p class="stat-s">The quick way is the light table at the top of the page. Here you can also say which app a photo is for and pair a before with its after, or a coin's two sides.</p>
      <form class="form" id="g-form">
        <label class="f">For<select name="pillar">${PILLARS.map((p) => `<option>${p}</option>`).join("")}</select></label>
        <label class="f">Kind<select name="role"><option value="single">Just a photo</option><option value="obverse">Coin, front</option><option value="reverse">Coin, back</option><option value="before">Before</option><option value="after">After</option></select></label>
        <label class="f">Pair name<input name="pairId" maxlength="40" placeholder="deck-east"></label>
        <label class="f wide">Caption<input name="caption" maxlength="140" placeholder="Bathroom before the demo"></label>
        <label class="f wide">Photos<input name="files" type="file" accept="image/*" multiple required></label>
        <button class="btn" type="submit">Add to the album</button>
      </form>
      <p class="note">Each photo is redrawn here, which leaves its location, camera serial number and hidden thumbnail behind. It gets a fingerprint to catch look-alikes and a coin-photo grade, and it stays on this phone.</p></div></section>
    <section id="p-exif" role="tabpanel" class="grid"><div id="argus-exif" class="span-12"></div></section>
    <section id="p-coin" role="tabpanel" class="grid"><div class="glass span-12"><h2>Is this coin photo good enough?</h2>
      <p class="note">Pick a coin photo and it is checked against twenty rules: size, framing, glare, dark shadows, contrast, sharpness and colour cast. Photos you add get this grade by themselves.</p>
      <form class="form"><label class="f wide">A coin photo<input id="qc-file" type="file" accept="image/*"></label></form>
      <div id="qc-summary" style="margin-top:10px"></div>
      <div id="qc-rules" class="qc-grid"></div>
    </div></section>
    <section id="p-cmp" role="tabpanel" class="grid"><div class="glass span-12"><h2>Before and after</h2>
      <p class="note">Pick two of your photos and drag the line between them. Photos added as Before or After are easiest to find here.</p>
      <form class="form"><label class="f">Before<select id="cmp-a"></select></label><label class="f">After<select id="cmp-b"></select></label></form>
      <div class="cmp-wrap" id="cmp-box"><canvas id="cmp-ca"></canvas><canvas id="cmp-cb" class="cmp-after"></canvas><div class="cmp-line"></div><span class="cmp-label left">BEFORE</span><span class="cmp-label right">AFTER</span></div>
      <input id="cmp-range" type="range" min="0" max="100" value="50" style="width:100%" aria-label="Before and after split position">
    </div></section>
    <dialog id="g-view" class="viewer"><form method="dialog"><button class="btn quiet small" aria-label="Close">Close</button></form><img alt=""><p class="cap"></p><div class="row-actions" id="g-view-acts"></div></dialog>`;

  const idb = new Promise((res, rej) => {
    const r = indexedDB.open("prometheus-argus", 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("photos")) r.result.createObjectStore("photos", { keyPath: "id" }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = async (mode, fn) => { const db = await idb; return new Promise((res, rej) => { const t = db.transaction("photos", mode), s = t.objectStore("photos"); const out = fn(s); t.oncomplete = () => { if (mode === "readwrite") window.dispatchEvent(new Event("argus:changed")); res(out && out.result !== undefined ? out.result : out); }; t.onerror = () => rej(t.error); }); };
  let mirrorHeld=false;
  const allLocal = async () => {
    const rows=await tx("readonly", (s) => s.getAll());
    if(rows.some(r=>!policy.allowPhoto(r)))mirrorHeld=true;
    return rows.filter(policy.allowPhoto);
  };

  function syncIdbMirror(rows) {
    // Preserve historical mirrors if protected-labelled legacy rows exist.
    if(mirrorHeld)return;
    const list = rows || [];
    try {
      const meta = list.map(({ id, pillar, caption, at, dhash, grade, pairId, pairRole, width, height }) => ({ id, pillar, caption, at, dhash, grade, pairId, pairRole, width, height }));
      localStorage.setItem("prometheus.argus.idbMeta", JSON.stringify(meta));
    } catch {}
    Promise.all(list.map((r) => new Promise((res) => {
      const base = { id: r.id, pillar: r.pillar, caption: r.caption, at: r.at, dhash: r.dhash, grade: r.grade, pairId: r.pairId, pairRole: r.pairRole, width: r.width, height: r.height };
      if (r.blobDataUrl) return res({ ...base, blobDataUrl: r.blobDataUrl });
      if (!r.blob) return res({ ...base, blobDataUrl: null });
      const fr = new FileReader();
      fr.onload = () => res({ ...base, blobDataUrl: typeof fr.result === "string" ? fr.result : null });
      fr.onerror = () => res({ ...base, blobDataUrl: null });
      fr.readAsDataURL(r.blob);
    }))).then((full) => {
      try { localStorage.setItem("prometheus.argus.idbSnapshot", JSON.stringify(full)); } catch {}
    }).catch(() => {});
  }

  function dHashFromCanvas(srcCv) {
    const c = document.createElement("canvas"); c.width = 9; c.height = 8;
    const g = c.getContext("2d"); g.drawImage(srcCv, 0, 0, 9, 8);
    const d = g.getImageData(0, 0, 9, 8).data;
    const lum = (i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let hi = 0, lo = 0, bit = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const l = lum((y * 9 + x) * 4), r = lum((y * 9 + x + 1) * 4);
      if (l > r) { if (bit < 32) hi |= (1 << bit); else lo |= (1 << (bit - 32)); }
      bit++;
    }
    return ((hi >>> 0).toString(16).padStart(8, "0")) + ((lo >>> 0).toString(16).padStart(8, "0"));
  }
  const hamming = (h1, h2) => {
    if (!h1 || !h2 || h1.length !== 16 || h2.length !== 16) return 64;
    let dist = 0;
    for (let k = 0; k < 2; k++) {
      let x = (parseInt(h1.slice(k * 8, k * 8 + 8), 16) ^ parseInt(h2.slice(k * 8, k * 8 + 8), 16)) >>> 0;
      while (x) { x &= x - 1; dist++; }
    }
    return dist;
  };

  function evaluateCoinQC(cv) {
    const w = cv.width, h0 = cv.height, ar = Math.max(w, h0) / Math.max(1, Math.min(w, h0));
    const sw = 128, sh = 128, tc = document.createElement("canvas"); tc.width = sw; tc.height = sh;
    const g = tc.getContext("2d"); g.drawImage(cv, 0, 0, sw, sh);
    const d = g.getImageData(0, 0, sw, sh).data;
    let sumL = 0, sumSq = 0, clipHi = 0, crushLo = 0, edgeSum = 0, edgeCnt = 0, satSum = 0;
    const quad = [0, 0, 0, 0], qn = [0, 0, 0, 0];
    const centerBox = { lum: 0, n: 0 }, borderBox = { lum: 0, n: 0 };
    const L = new Float32Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = (y * sw + x) * 4, r = d[i], g0 = d[i + 1], b = d[i + 2];
      const yv = 0.299 * r + 0.587 * g0 + 0.114 * b;
      L[y * sw + x] = yv; sumL += yv; sumSq += yv * yv;
      if (yv >= 248) clipHi++; if (yv <= 10) crushLo++;
      const mx = Math.max(r, g0, b), mn = Math.min(r, g0, b);
      satSum += mx ? (mx - mn) / mx : 0;
      const qi = (y >= sh / 2 ? 2 : 0) + (x >= sw / 2 ? 1 : 0);
      quad[qi] += yv; qn[qi]++;
      if (x > 24 && x < 104 && y > 24 && y < 104) { centerBox.lum += yv; centerBox.n++; } else { borderBox.lum += yv; borderBox.n++; }
    }
    for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) {
      const p = y * sw + x;
      const gx = Math.abs(L[p + 1] - L[p - 1]), gy = Math.abs(L[p + sw] - L[p - sw]);
      edgeSum += gx + gy; edgeCnt++;
    }
    const N = sw * sh, mean = sumL / N, std = Math.sqrt(Math.max(0, sumSq / N - mean * mean));
    const qMeans = quad.map((s, i) => s / Math.max(1, qn[i])), lightSpread = Math.max(...qMeans) - Math.min(...qMeans);
    const clipPct = clipHi / N * 100, crushPct = crushLo / N * 100, acutance = edgeSum / Math.max(1, edgeCnt), avgSat = satSum / N;
    const centerDiff = Math.abs(centerBox.lum / Math.max(1, centerBox.n) - borderBox.lum / Math.max(1, borderBox.n));
    const rules = [
      ["1. Long edge >= 800 px", Math.max(w, h0) >= 800, `${Math.max(w, h0)} px`],
      ["2. Short edge >= 600 px", Math.min(w, h0) >= 600, `${Math.min(w, h0)} px`],
      ["3. Square/balanced framing (<= 1.65x)", ar <= 1.65, `${ar.toFixed(2)}:1`],
      ["4. Minimum contrast spread (std >= 26)", std >= 26, `std ${std.toFixed(1)}`],
      ["5. Not washed out (std <= 88)", std <= 88, `std ${std.toFixed(1)}`],
      ["6. Exposure floor (mean >= 48)", mean >= 48, `${mean.toFixed(0)}/255`],
      ["7. Exposure ceiling (mean <= 215)", mean <= 215, `${mean.toFixed(0)}/255`],
      ["8. Highlight glare < 4.5%", clipPct < 4.5, `${clipPct.toFixed(1)}%`],
      ["9. Extreme blowout < 1.5% above 250", clipPct < 1.5, `${clipPct.toFixed(1)}%`],
      ["10. Shadow crush < 12%", crushPct < 12, `${crushPct.toFixed(1)}%`],
      ["11. Even left-right lighting (< 38 delta)", Math.abs((qMeans[0] + qMeans[2]) / 2 - (qMeans[1] + qMeans[3]) / 2) < 38, `Δ${Math.abs((qMeans[0] + qMeans[2]) / 2 - (qMeans[1] + qMeans[3]) / 2).toFixed(0)}`],
      ["12. Even top-bottom lighting (< 42 delta)", Math.abs((qMeans[0] + qMeans[1]) / 2 - (qMeans[2] + qMeans[3]) / 2) < 42, `Δ${Math.abs((qMeans[0] + qMeans[1]) / 2 - (qMeans[2] + qMeans[3]) / 2).toFixed(0)}`],
      ["13. Max quadrant skew <= 55", lightSpread <= 55, `${lightSpread.toFixed(0)}`],
      ["14. Edge sharpness / acutance >= 14", acutance >= 14, `${acutance.toFixed(1)}`],
      ["15. Crisp relief detail (>= 20)", acutance >= 20, `${acutance.toFixed(1)}`],
      ["16. Center-to-rim subject separation >= 6", centerDiff >= 6, `Δ${centerDiff.toFixed(1)}`],
      ["17. Controlled color cast (sat <= 0.42)", avgSat <= 0.42, `${(avgSat * 100).toFixed(0)}%`],
      ["18. Non-flat surface entropy", acutance * std > 420, `${Math.round(acutance * std)}`],
      ["19. No clipped specular ringout", clipPct + crushPct < 14, `${(clipPct + crushPct).toFixed(1)}%`],
      ["20. Archive print-ready pixels >= 0.48 MP", w * h0 >= 480000, `${(w * h0 / 1e6).toFixed(2)} MP`],
    ];
    const score = Math.round(rules.filter((r) => r[1]).length / rules.length * 100);
    return { score, rules };
  }

  async function clean(file) {
    /* ARG-GEM-11 (2026-11-22): a HEIC/HEIF photo this browser cannot decode is refused with the way out, never half cleaned. */
    const heif = /image\/hei[cf]/i.test(file.type || "") || /\.(heic|heif)$/i.test(file.name || "");
    let bmp;
    try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) { throw new Error(heif ? `${file.name}: this browser cannot read HEIC photos, so Argus cannot clean it. Send it as JPEG, or turn off "High efficiency pictures" in the camera settings.` : `${file.name}: this image could not be read (${e.message}).`); }
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), cv = document.createElement("canvas");
    cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    const dhash = dHashFromCanvas(cv), qc = evaluateCoinQC(cv);
    const blob = await new Promise((res) => cv.toBlob(res, "image/webp", 0.86));
    return { blob, dhash, grade: qc.score, width: cv.width, height: cv.height };
  }

  let local = [], urls = [], pill = "", sub = "", dupOnly = false, compareEpoch = 0, cap = 24;   // the album shows 24 photos, then Show more (about five phone screens)

  function findDupSet() {
    const dups = new Set();
    for (let i = 0; i < local.length; i++) for (let j = i + 1; j < local.length; j++) {
      if (hamming(local[i].dhash, local[j].dhash) <= 6) { dups.add(local[i].id); dups.add(local[j].id); }
    }
    return dups;
  }

  function render() {
    urls.forEach(URL.revokeObjectURL); urls = [];
    const dups = findDupSet();
    $("#g-dup-toggle").textContent = dupOnly ? `Show every photo` : `Only the look-alikes (${dups.size})`;
    /* with nothing in the album, no counts of nothing: one calm line and a way to add (round 2, fresh eyes) */
    $("#g-top").hidden = !local.length; const sb = document.getElementById("a-stagebox"); if (sb) sb.hidden = !local.length;
    $("#g-dup-toggle").hidden = !dups.size && !dupOnly;
    const items = local.map((p) => {
      return { blob: p.blob, pillar: p.pillar, title: p.caption || p.pillar, sub: String(p.at || "").slice(0, 10), group: p.pairId || p.pillar, id: p.id, local: true, dup: dups.has(p.id), grade: p.grade, role: p.pairRole, pairId: p.pairId };
    });
    $("#g-n").textContent = items.length;
    $("#g-n-s").textContent = (PILLARS.map((p) => [p, items.filter((i) => i.pillar === p).length]).filter((x) => x[1]).map((x) => `${x[0]} ${x[1]}`).join(" · ") || "No photos yet.") + (dups.size ? ` · ${dups.size} look-alikes` : "");
    const gp = $("#g-pill"); gp.innerHTML = "";
    const here = PILLARS.filter((p) => items.some((i) => i.pillar === p)); gp.hidden = here.length < 2 && !pill;   // one app only: no lone "Every app" chip
    ["", ...here].forEach((p) => gp.append(h("button.chip" + (p === pill ? ".on" : ""), { type: "button", onclick: () => { pill = p; sub = ""; cap = 24; render(); } }, p || "Every app")));
    const inP = items.filter((i) => (!pill || i.pillar === pill) && (!dupOnly || i.dup)), groups = [...new Set(inP.map((i) => i.group))].sort();
    const gs = $("#g-sub"); gs.innerHTML = "";
    if (pill && groups.length > 1) ["", ...groups].forEach((g) => gs.append(h("button.chip" + (g === sub ? ".on" : ""), { type: "button", onclick: () => { sub = g; cap = 24; render(); } }, g || "All")));
    const q = $("#g-q").value.trim().toLowerCase();
    const shown = inP.filter((i) => (!sub || i.group === sub) && (!q || `${i.title} ${i.sub} ${i.id} ${i.group} ${i.pairId || ""} ${i.role || ""}`.toLowerCase().includes(q)));
    const grid = $("#g-grid"); grid.innerHTML = "";
    if (!shown.length) grid.append(local.length ? h("p.empty.a-none", null, dupOnly ? "No look-alikes." : "No photos match.")
      : h("div.a-none", null, h("p", null, "No photos on this phone yet."), h("button.btn", { type: "button", onclick: () => (window.__argusRoom ? window.__argusRoom.pick() : $("#t-add").click()) }, "Add photos")));
    shown.slice(0, cap).forEach((i) => {
      if (i.local && i.blob instanceof Blob) { i.src = URL.createObjectURL(i.blob); urls.push(i.src); }
      grid.append(h("button.ph", { type: "button", title: i.title, onclick: () => open(i) },
      h("img", { src: i.src, alt: i.title, loading: "lazy", decoding: "async", onerror: i.fallback ? (e) => { const im = e.currentTarget || e.target; if (im && im.src !== i.fallback) { im.src = i.fallback; i.src = i.fallback; } } : null }),
      i.dup ? h("b.ph-dup", null, "Look-alike") : null,
      i.grade != null ? h("b.ph-badge", null, `${i.role && i.role !== "single" ? i.role[0].toUpperCase() + " · " : ""}${i.grade}%`) : null,
      h("span", null, i.title, h("small", null, `${i.pillar}${i.pairId ? " · " + i.pairId : ""} · ${i.sub}`))));
    });
    const more = $("#g-more-row"), left = shown.length - Math.min(cap, shown.length); more.hidden = left <= 0;
    if (left > 0) more.replaceChildren(h("button.btn.quiet", { id: "g-more", type: "button", onclick: () => { cap += 48; render(); } }, `Show ${Math.min(48, left)} more`), h("span.stat-s", null, `${left} more here, or `, h("a", { href: "gallery/" }, "page through the whole archive")));
    syncCompareOptions();
  }

  function open(i) {
    const d = $("#g-view"); d.querySelector("img").src = i.src || ""; d.querySelector("img").alt = i.title;
    d.querySelector(".cap").textContent = `${i.title} · ${i.sub} · ${i.pillar}${i.pairId ? ` · pair ${i.pairId}` : ""}${i.grade != null ? ` · coin-photo grade ${i.grade}%` : ""}`;
    const a = $("#g-view-acts"); a.innerHTML = "";
    if (i.local) a.append(h("a.btn.quiet.small",{href:"gallery/#rec="+encodeURIComponent("argus/photo/"+encodeURIComponent(String(i.id)))},"Open in the photo archive"));
    if (i.local) a.append(h("button.btn.quiet.small", { type: "button", onclick: async () => { if (!confirm("Remove this photo from the album?")) return; await tx("readwrite", (s) => s.delete(i.id)); d.close(); local = await allLocal(); syncIdbMirror(local); render(); dispatchEvent(new CustomEvent("argus:photos")); toast("Removed"); } }, "Delete"));
    d.showModal();
  }

  /* No demo images: with no photos of the user's own on this device, the compare shows an honest
     empty state instead of a painted stand-in. */
  function paintEmptyCompare(cv) {
    cv.width = 640; cv.height = 400; const g = cv.getContext("2d");
    g.fillStyle = "#10151d"; g.fillRect(0, 0, 640, 400);
    g.strokeStyle = "rgba(159,212,230,.35)"; g.lineWidth = 2; g.strokeRect(14, 14, 612, 372);
    g.textAlign = "center";
    g.fillStyle = "#dfe6f5"; g.font = "600 19px Outfit, sans-serif";
    g.fillText("No photos on this device yet", 320, 182);
    g.font = "400 14px Outfit, sans-serif"; g.fillStyle = "rgba(223,230,245,.72)";
    g.fillText("Add a before and an after photo,", 320, 212);
    g.fillText("then pick them here to compare.", 320, 234);
    g.textAlign = "left";
  }

  function syncCompareOptions() {
    const sa = $("#cmp-a"), sb = $("#cmp-b"); if (!sa || !sb) return;
    const prevA=sa.value,prevB=sb.value;
    for(const select of [sa,sb]){
      select.replaceChildren();
      if(!local.length)select.append(new Option("No photos on this device yet",""));
      for(const p of local)select.append(new Option(String(p.caption||p.pillar||"Untitled")+" ("+String(p.pairRole||"photo")+")",String(p.id)));
    }
    if(local.some(p=>String(p.id)===prevA))sa.value=prevA;
    if(local.some(p=>String(p.id)===prevB))sb.value=prevB;
    else if(local.length>1)sb.selectedIndex=1;
    drawCompare();
  }

  async function drawCompare() {
    const token=++compareEpoch,ca=$("#cmp-ca"),cb=$("#cmp-cb");
    if(!ca||!cb)return;
    if(!local.length){paintEmptyCompare(ca);paintEmptyCompare(cb);return;}
    const entries=[[ca,$("#cmp-a").value],[cb,$("#cmp-b").value]];
    for(const [canvas,id] of entries){
      if(token!==compareEpoch)return;
      const row=local.find(p=>String(p.id)===id);
      let bmp;
      try{
        if(!row||!(row.blob instanceof Blob))throw Error("Missing image");
        bmp=await createImageBitmap(row.blob);
        if(token!==compareEpoch)return;
        canvas.width=640;canvas.height=400;const g=canvas.getContext("2d");
        g.fillStyle="#10151d";g.fillRect(0,0,640,400);
        const scale=Math.min(640/bmp.width,400/bmp.height),w=bmp.width*scale,h=bmp.height*scale;
        g.drawImage(bmp,(640-w)/2,(400-h)/2,w,h);
      }catch{
        if(token!==compareEpoch)return;
        canvas.width=640;canvas.height=400;const g=canvas.getContext("2d");
        g.fillStyle="#10151d";g.fillRect(0,0,640,400);g.fillStyle="#dfe6f5";g.font="16px sans-serif";g.textAlign="center";g.fillText("Selected photo unavailable",320,200);
      }finally{bmp?.close();}
    }
  }
  window.addEventListener("pagehide",()=>{compareEpoch++;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];});
  window.addEventListener("pageshow",e=>{if(e.persisted)render();});

  $("#cmp-range").addEventListener("input", (e) => $("#cmp-box").style.setProperty("--pos", e.target.value + "%"));
  $("#cmp-a").addEventListener("change", drawCompare); $("#cmp-b").addEventListener("change", drawCompare);
  $("#g-dup-toggle").addEventListener("click", () => { dupOnly = !dupOnly; cap = 24; render(); });

  $("#qc-file").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    let bmp; try { bmp = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (err) { toast(`${f.name} is not a picture this browser can read: pick a photo`); e.target.value = ""; return; }   // was silent (Muse, 12 Dec 2026)
    const cv = document.createElement("canvas"); cv.width = bmp.width; cv.height = bmp.height; cv.getContext("2d").drawImage(bmp, 0, 0);
    const res = evaluateCoinQC(cv);
    $("#qc-summary").innerHTML = `<div class="kv"><span>Grade (${esc(f.name)} · ${cv.width}×${cv.height})</span><b>${res.score}% (${res.rules.filter((r) => r[1]).length} of 20 good)</b></div>`;
    $("#qc-rules").innerHTML = res.rules.map(([label, ok, val]) => `<div class="qc-item ${ok ? "pass" : "fail"}"><b>${ok ? "Good" : "Check"}</b> · ${label}<div class="stat-s">${val}</div></div>`).join("");
  });

  $("#g-q").addEventListener("input", () => { cap = 24; render(); });
  /* Photos asked for by another pillar (Hearth: "Add photos in Argus" on a renovation or an item): the form opens filled in, and the
     photos saved from it are linked to that record (docs/architecture/RECORDS.md). Nothing is stored until Add is pressed. */
  let pendingShow = null;
  const hand = PK.takeHand ? PK.takeHand("argus", "add-photos") : null;
  const handRef=hand?.link?.to&&window.PRec?PRec.parse(hand.link.to):null;
  if (hand&&!policy.isProtectedLabel(hand.fields?.pillar)&&(!hand?.link?.to||handRef&&!policy.isProtectedLabel(handRef.pillar))) {
    const f = $("#g-form");
    const set = (k, v) => { if (v == null || !f.elements[k]) return; const el = f.elements[k]; if (el.tagName === "SELECT" && ![...el.options].some((o) => (o.value || o.textContent) === v)) return; el.value = v; };
    set("pillar", (hand.fields || {}).pillar); set("role", (hand.fields || {}).role); set("pairId", (hand.fields || {}).pairId); set("caption", (hand.fields || {}).caption);
    const to = hand.link && window.PRec ? PRec.resolve(hand.link.to) : null;
    if (to && to.found) {
      pendingShow = { ...hand.link, back: hand.back || "", title: to.title, pillar: to.pillar };
      f.prepend(h("p.stat-s", { id: "g-for" }, `Photos added here are linked to ${to.title} (${to.pillar[0].toUpperCase() + to.pillar.slice(1)}).`));
    }
    setTimeout(() => { if (PK.reveal) PK.reveal(f); }, 150);
  }

  /* One way in for every photo (22 Dec 2026): the light table in the room (room.js, ARGUS.add) and this form both clean each file, store
     it in this device's album and return the new ids, so the room can show them and Undo can take exactly those away again. */
  async function addFiles(files, meta, step) {
    const made = [], fails = [];
    for (let k = 0; k < files.length; k++) {
      const file = files[k]; if (step) step(k + 1, files.length);
      try {
        const res = await clean(file);
        const pid = Date.now() + "-" + Math.random().toString(36).slice(2, 6); made.push(pid);
        await tx("readwrite", (s) => s.put({ id: pid, pillar: meta.pillar, pairRole: meta.role || "single", pairId: String(meta.pairId || "").trim(), caption: String(meta.caption || "").trim() || file.name, at: new Date(Date.now() + k).toISOString(), blob: res.blob, dhash: res.dhash, grade: res.grade, width: res.width, height: res.height }));
      } catch (err) { fails.push(err.message); }
    }
    local = await allLocal(); syncIdbMirror(local); render(); dispatchEvent(new CustomEvent("argus:photos"));
    return { made, fails };
  }
  async function removeIds(ids) {
    const gone = new Set(ids.map(String)); if (!gone.size) return 0;
    await tx("readwrite", (s) => { for (const id of gone) s.delete(id); });
    local = await allLocal(); syncIdbMirror(local); render(); dispatchEvent(new CustomEvent("argus:photos"));
    return gone.size;
  }

  $("#g-form").addEventListener("submit", async (e) => {
    e.preventDefault(); const f = e.target, files = [...f.files.files];
    if(!PILLARS.includes(f.pillar.value))return toast("Midas photos stay protected in their owner app.");
    if (!files.length) return PK.need(f.files, "Pick a photo first");   // Muse, 12 Dec 2026: an empty Add read as a dead button
    const { made, fails } = await addFiles(files, { pillar: f.pillar.value, role: f.role.value, pairId: f.pairId.value, caption: f.caption.value }), n = made.length;
    fails.forEach((m) => toast(m));
    f.files.value = "";
    if (pendingShow && n && window.PLinks && window.PRec) {
      for (const pid of made) if (local.some((x) => x.id === pid)) PLinks.linkRefs(PRec.ref("argus", "photo", pid), pendingShow.to, { kind: pendingShow.kind || "shows", label: pendingShow.label || pendingShow.title, basis: "user" });
      const note = $("#g-for"); if (note) { note.replaceChildren(`Linked to ${pendingShow.title}. `, pendingShow.back ? h("a", { href: pendingShow.back }, `Back to it in ${pendingShow.pillar[0].toUpperCase() + pendingShow.pillar.slice(1)}`) : ""); note.id = "g-filed"; }
      toast(`Added ${n} photo${n === 1 ? "" : "s"} (camera and location details removed) and linked to ${pendingShow.title}`); pendingShow = null;
    } else toast(`Added ${n} photo${n === 1 ? "" : "s"} (camera and location details removed)`);
  });

  /* Auditor's-console renderers for the Corpus Binder: numbered rails, a directory tree,
     audit lists and step flows. Presentation only — every string comes from corpus-data.js. */
  /* spoken to you: the two protocol lines a device seeded before 22 Dec 2026 still keeps in the third person read as the shipped file now does (display only) */
  const SAID = [["He copies the decision code the app gives him back into chat.", "You copy the decision code the app gives you back into chat."], ["while Joseph is away — if so, everything stays staged and he taps the trash when he's back.", "while you are away — if so, everything stays staged and you tap the trash when you're back."]];
  const you = (x) => SAID.reduce((t, [o, n]) => t.split(o).join(n), String(x ?? ""));
  const railRows = (arr) => `<ol class="rail">${arr.map((x, i) => `<li><span class="rail-n">${String(i + 1).padStart(2, "0")}</span><span class="rail-t">${esc(you(x))}</span></li>`).join("")}</ol>`;
  const flowSteps = (arr) => `<ol class="flow">${arr.map((x, i) => `<li><span class="flow-n">Step ${i + 1}</span><span class="flow-t">${esc(x)}</span></li>`).join("")}</ol>`;
  const auditList = (arr, cls) => `<ul class="audit ${cls}">${arr.map((x) => `<li>${esc(you(x))}</li>`).join("")}</ul>`;


  let titanCoins=null;
  async function paintTitanCoins(){
    const box=$("#c-titan"); if(!box)return;
    if(!titanCoins){
      box.replaceChildren(h("p.note",null,"Loading Titan coin photos…"));
      try{
        const r=await fetch("https://jpavia10.github.io/titan-reliquary/data/index.json");
        if(!r.ok)throw new Error("HTTP "+r.status);
        const idx=await r.json(); titanCoins=[];
        for(const k of ["flips","bullion","tokens","sets","stamps","albums","coins"]){
          for(const c of (Array.isArray(idx[k])?idx[k]:[])){
            if(c&&typeof c.thumb==="string"&&c.thumb)titanCoins.push(c);
          }
        }
      }catch(e){ box.replaceChildren(h("p.note",null,"Titan coin photos could not load: "+e.message),h("a.btn.quiet",{href:"https://jpavia10.github.io/titan-reliquary/",rel:"noopener noreferrer"},"Open Titan")); return; }
    }
    const q=h("input",{type:"search",placeholder:"Search scan, country, year, denomination","aria-label":"Search Titan coin photos"});
    const status=h("p.note"); const grid=h("div.album"); const more=h("button.btn.quiet",{type:"button"},"Show more");
    let cap=60;
    const draw=()=>{
      const terms=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const rows=titanCoins.filter(c=>{const hay=[c.scan,c.ser,c.country,c.year,c.denom,c.label,c.kind].join(" ").toLowerCase();return terms.every(t=>hay.includes(t));});
      status.textContent=rows.length+" Titan coin photos · read live from Titan · Midas remains protected";
      grid.replaceChildren(...rows.slice(0,cap).map(c=>{
        const fig=h("figure"); const img=h("img",{src:"https://jpavia10.github.io/titan-reliquary/"+c.thumb.replace(/^\//,""),alt:c.label||c.scan||"Titan coin",loading:"lazy",decoding:"async"});
        fig.append(img,h("figcaption",null,(c.scan?c.scan+" · ":"")+(c.label||[c.country,c.year,c.denom].filter(Boolean).join(" · "))));
        return fig;
      }));
      more.hidden=rows.length<=cap;
    };
    q.addEventListener("input",()=>{cap=60;draw();});
    more.onclick=()=>{cap+=60;draw();};
    box.replaceChildren(q,status,grid,more,h("a.btn.quiet",{href:"catalog/?source=titan",rel:"noopener"},"Open in asset catalog"),h("a.btn.quiet",{href:"https://jpavia10.github.io/titan-reliquary/",rel:"noopener noreferrer"},"Open Titan"));
    draw();
  }

  function paintCorpus() {
    const C = corpus(); if (!C) return;
    const D = C.dupReview;
    const figParts = String(D.remainingLabel).split(" ");
    const figNum = figParts.shift() || D.remainingLabel, figUnit = figParts.join(" ");
    $("#c-dup").innerHTML = `
      <div class="snap">
        <div class="snap-fig">
          <div class="stat-k">Pairs remaining</div>
          <div class="snap-num">${esc(figNum)}${figUnit ? ` <small>${esc(figUnit)}</small>` : ""}</div>
        </div>
        <div class="stamp" role="img" aria-label="Snapshot as of ${esc(D.remainingAsOf)} — not a live count">
          <span class="stamp-k">Snapshot</span><span class="stamp-d">${esc(D.remainingAsOf)}</span><span class="stamp-s">Not a live count</span>
        </div>
      </div>
      <p class="note snap-note">${esc(D.countNote)}</p>
      <div class="kv"><span>Queue file · one file, link-shared</span><b class="mono">${esc(D.queuePath)}</b></div>
      <div class="kv"><span>Drive file ID</span><b class="mono">${esc(D.queueFileId)}</b></div>
      <h3 class="sub-h">How a review runs</h3>${railRows(D.flow)}
      <div class="row-actions" style="margin-top:12px"><a class="btn small" href="${esc(D.appUrl)}" target="_blank" rel="noopener noreferrer">Open the review app</a></div>`;
    $("#c-protocol").innerHTML = railRows(D.protocol);
    $("#c-vault").innerHTML = `
      <div class="tree">
        <div class="tree-root mono">Sebastian/</div>
        <div class="tree-node mono">Vault/</div>
        <div class="tree-kids">${C.vault.targets.map((t) => `<div class="tree-row"><span class="tree-kind">${esc(t.kind)}</span><span class="tree-path mono">${esc(t.path)}</span></div>`).join("")}</div>
      </div>
      <p class="note">${esc(C.vault.yearRule)}</p><p class="note">${esc(C.vault.rootNote)}</p>`;
    $("#c-bounds").innerHTML = `<h3 class="sub-h bad-h">Never target</h3>${auditList(C.boundaries.never, "never")}`
      + `<h3 class="sub-h good-h">Hunt first</h3>${auditList(C.boundaries.hunt, "hunt")}`
      + `<h3 class="sub-h">Standing rules</h3>${auditList(C.boundaries.rules, "rules")}`;
    paintTitanCoins();
    paintBatches();
  }

  function paintBatches() {
    const box = $("#c-batches"); if (!box) return;
    const rows = S.list("batches").slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const total = rows.reduce((s, r) => s + (+r.pairs || 0), 0);
    box.innerHTML = (rows.length ? `<div class="kv"><span>Logged here: ${rows.length} batch${rows.length === 1 ? "" : "es"} · ${total} pairs</span></div>` : "")
      + (rows.map((r) => `<div class="kv"><span>${esc(r.date)} · ${esc(r.pairs)} pairs${r.note ? ` · ${esc(r.note)}` : ""}</span><span class="row-actions"><button class="btn quiet small" type="button" data-batch-del="${esc(r.id)}">Remove</button></span></div>`).join("")
      || `<p class="empty">No batches logged yet. The pre-app batches (1–7) were executed from chat decision codes; log new ones here as they run.</p>`);
    box.querySelectorAll("[data-batch-del]").forEach((b) => (b.onclick = () => { S.remove("batches", b.dataset.batchDel); paintBatches(); }));
  }

  $("#c-batch-form").addEventListener("submit", (e) => {
    e.preventDefault(); const f = e.target;
    const pairs = +f.pairs.value || 0;
    S.add("batches", { date: f.date.value, pairs, note: f.note.value.trim() });
    if (window.PB && PB.events) PB.events.publish({ type: "argus.photo.cleaned", pillar: "argus", count: pairs || 1, title: f.note.value.trim() || `${pairs} pairs` });
    f.reset(); toast("Batch logged"); paintBatches();
  });

  $("#export").onclick = () => download(`argus_${day()}.json`, { v: 2, pillar: "argus", exported: new Date().toISOString(), meta: local.map(({ id, pillar, caption, at, dhash, grade, pairId, pairRole }) => ({ id, pillar, caption, at, dhash, grade, pairId, pairRole })), corpus: policy.publicCorpus(S.get("corpus", null)), batches: S.list("batches") });
  /* Import used to read the file, say how many photo records it held, and keep nothing (22 Dec 2026): the review batches the export
     carries were never restored. It now adds the batches this device does not have yet, and the corpus binder when this device has
     none; the photos themselves never travel in the file, and it says so. */
  $("#import").onclick = async () => { const f = await pickFile(); if (!f) return; try {
    const obj = JSON.parse(await f.text()), plan = importPlan(obj, S.list("batches"), S.get("corpus", null));
    if (plan.error) return toast(plan.error);
    if (plan.batches.length) S.set("batches", [...S.list("batches"), ...plan.batches]);
    if (plan.corpus) S.set("corpus", policy.publicCorpus(plan.corpus));
    paintCorpus();
    toast(`Restored ${plan.batches.length} review batch${plan.batches.length === 1 ? "" : "es"}${plan.corpus ? " and the corpus binder" : ""}. The file lists ${plan.photos} photo${plan.photos === 1 ? "" : "s"}; the pictures stay on the device that added them.`);
  } catch (e) { toast(e.message); } };

  $("#c-batch-form").date.value = day();
  paintCorpus();

  /* Offline Clean-WebP EXIF & GPS Scrubber */
  (function mountExifScrubber() {
    const host = $("#app");
    if (!host || typeof host.appendChild !== "function" || $("#ar-scrub-v2")) return;
    const sec = h("section.glass", { id: "ar-scrub-v2", style: "margin-top:14px" });
    sec.innerHTML = `<h2>Copy a photo without location</h2>
      <p class="stat-s">Before you list something on Agora or post a photo, pick it here: you get a copy without its location and camera details, saved to your downloads. Nothing is uploaded, and it isn't added to the album.</p>
      <div class="row-actions" style="gap:8px;align-items:center;margin-top:8px">
        <input type="file" id="ar-scrub-in" accept="image/*" multiple>
        <span class="stat-s" id="ar-scrub-msg">Works offline, on this phone</span>
      </div>`;
    host.appendChild(sec);
    sec.querySelector("#ar-scrub-in").onchange = async (e) => {
      const files = [...(e.target.files || [])];
      if (!files.length) return;
      let done = 0;
      for (const f of files) {
        let bmp; try { bmp = await createImageBitmap(f); } catch (err) { toast(`${f.name} is not a picture this browser can read: skipped`); continue; }   // was silent (Muse, 12 Dec 2026)
        const cv = document.createElement("canvas");
        cv.width = bmp.width; cv.height = bmp.height;
        cv.getContext("2d").drawImage(bmp, 0, 0);
        const blob = await new Promise((r) => cv.toBlob(r, "image/webp", 0.88));
        if (blob) {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = f.name.replace(/\.[^.]+$/, "") + "_clean.webp";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
          done++;
        }
      }
      sec.querySelector("#ar-scrub-msg").textContent = `Saved ${done} clean ${done === 1 ? "copy" : "copies"} to your downloads (location and camera details removed).`;
      if (window.PB && PB.events) PB.events.publish({ type: "argus.photo.cleaned", pillar: "argus", title: `Scrubbed EXIF on ${done} photo(s)` });
      toast(`${done} clean ${done === 1 ? "copy" : "copies"} saved`);
    };
  })();

  /* for the painted lens room (room.js, 22 Dec 2026): the photos on this device, which look like duplicates, and the album's viewer */
  window.ARGUS = {
    photos: () => local, dups: () => findDupSet(), ready: false,
    open: (id) => { const p = local.find((x) => String(x.id) === String(id)); if (!p) return; const src = p.blob instanceof Blob ? URL.createObjectURL(p.blob) : ""; if (src) urls.push(src); open({ src, title: p.caption || p.pillar, sub: String(p.at || "").slice(0, 10), pillar: p.pillar, pairId: p.pairId, grade: p.grade, local: true, id: p.id }); },
    showDups: () => { if (!dupOnly) { dupOnly = true; cap = 24; render(); } },
    add: (files, meta) => addFiles([...files], { pillar: PILLARS.includes(meta && meta.pillar) ? meta.pillar : "Other", role: meta && meta.role, pairId: meta && meta.pairId, caption: meta && meta.caption }, meta && meta.step),
    remove: (ids) => removeIds(ids || []),
    pillars: PILLARS.slice(),
  };
  tabs(app, () => requestAnimationFrame(render));
  allLocal().then((r) => { local = r; syncIdbMirror(local); render(); window.ARGUS.ready = true; dispatchEvent(new CustomEvent("argus:photos")); });
  $("#g-src").replaceChildren(h("span",null,"Local Argus photos plus Titan coin photos in Review queue and the "),h("a",{href:"catalog/"},"asset catalog (512 Fort plates + Titan coins)"),h("span",null,". Midas remains protected."));
})();

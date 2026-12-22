/* Aesthetica · Gallery (V4.2): sequence a local exhibition, walk it full screen and reopen the saved order.
   Pictures stay in this browser (IndexedDB prometheus-aesthetica: the file and a small thumbnail, by fingerprint), never uploaded.
   Wall labels, exhibitions (title, statement, order) and where each walk stopped live in prometheus.aesthetica.*.
   Room actions: the peacock #walk, the pigment study #open, the loom #sequence. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const X = window.AESTHETICA_EXHIBIT;
  const S = store("aesthetica"), app = $("#app");
  const works = () => S.list("works"), rooms = () => S.list("rooms");
  const wById = (id) => works().find((w) => w.id === id), rById = (id) => rooms().find((r) => r.id === id);
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const putRoom = (r) => S.set("rooms", rooms().map((x) => (x.id === r.id ? r : x)));
  function current() { let id = S.get("current", null), r = id && rById(id); if (!r) { r = rooms()[0] || null; if (r) S.set("current", r.id); } return r; }

  /* ---------- the picture store ---------- */
  const DB = "prometheus-aesthetica", W = "works";
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => { let r; try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; } r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(W)) r.result.createObjectStore(W, { keyPath: "id" }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || Error("IndexedDB refused")); r.onblocked = () => rej(Error("IndexedDB blocked")); });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  async function idb(mode, fn) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(W, mode), st = t.objectStore(W); let out; const q = fn(st); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || Error("aborted")); }); }
  const getRec = (id) => idb("readonly", (st) => st.get(id)).catch(() => null);
  const putRec = (rec) => idb("readwrite", (st) => st.put(rec));
  const delRec = (id) => idb("readwrite", (st) => st.delete(id)).catch(() => {});
  const urls = new Map();   /* id + kind -> object URL, made once */
  async function urlOf(id, kind) {
    const k = id + ":" + kind; if (urls.has(k)) return urls.get(k);
    const rec = await getRec(id); const b = rec && (kind === "thumb" ? rec.thumb || rec.blob : rec.blob); if (!b) return null;
    const u = URL.createObjectURL(b); urls.set(k, u); return u;
  }
  async function fingerprint(file) {
    const MB = 1 << 20, head = await file.slice(0, MB).arrayBuffer(), tail = file.size > MB ? await file.slice(file.size - MB).arrayBuffer() : new ArrayBuffer(0);
    const both = new Uint8Array(head.byteLength + tail.byteLength); both.set(new Uint8Array(head), 0); both.set(new Uint8Array(tail), head.byteLength);
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", both));
    return X.key([...d].map((b) => b.toString(16).padStart(2, "0")).join(""), file.size);
  }
  async function thumbOf(file) {
    const bmp = await createImageBitmap(file), k = Math.min(1, 480 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k)); c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.8)); const out = { w: bmp.width, h: bmp.height, blob }; bmp.close && bmp.close(); return out;
  }
  async function addFiles(files, hangIn) {
    let added = 0; const ids = [];
    for (const f of files) {
      const ok = X.accept(f); if (ok.error) { toast(ok.error); continue; }
      if (works().length >= X.LIMIT.works) { toast(`The collection holds up to ${X.LIMIT.works} pictures.`); break; }
      let id; try { id = await fingerprint(f); } catch (_) { toast("This browser couldn't read that file."); continue; }
      const here = wById(id);
      if (here && !here.missing) { ids.push(id); continue; }
      let t; try { t = await thumbOf(f); } catch (_) { toast(`"${f.name}" couldn't be opened as a picture.`); continue; }
      try { await putRec({ id, blob: f, thumb: t.blob }); } catch (_) { toast("This browser has no room to keep that picture. Remove some, or open a smaller file."); continue; }
      if (here && here.missing) S.set("works", works().map((w) => (w.id === id ? { ...w, missing: false, w: t.w, h: t.h, type: f.type } : w)));
      else { S.set("works", works().concat(X.work({ id, name: f.name, type: f.type, size: f.size, w: t.w, h: t.h }))); added++; }
      ids.push(id);
    }
    if (hangIn && ids.length) { const r = rById(hangIn); if (r) putRoom(X.hang(r, ids)); }
    if (added) toast(added === 1 ? "Added to the collection." : `${added} pictures added to the collection.`);
    paint();
    return ids;
  }
  const picker = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/gif,image/avif", multiple: "", hidden: "", id: "ae-pick", "aria-label": "Open pictures" });
  let pickInto = null;
  picker.addEventListener("change", async () => { const files = [...picker.files]; picker.value = ""; await addFiles(files, pickInto); pickInto = null; });
  document.body.append(picker);
  const openPicker = (into) => { pickInto = into || null; picker.click(); };

  /* ---------- the page ---------- */
  app.innerHTML = `
    <div class="glass ae-head" id="ae-head"></div>
    <div class="tabs" role="tablist" aria-label="Aesthetica">
      <button class="tab" type="button" role="tab" data-tab="sequence" aria-selected="true">The sequence</button>
      <button class="tab" type="button" role="tab" data-tab="collection" aria-selected="false">The collection</button>
    </div>
    <section id="ae-sequence" class="ae-pane" role="tabpanel" aria-label="The sequence"></section>
    <section id="ae-collection" class="ae-pane" role="tabpanel" aria-label="The collection" hidden></section>`;
  let tab = "sequence";
  function switchTab(next, quiet) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#ae-sequence").hidden = next !== "sequence"; $("#ae-collection").hidden = next !== "collection";
    if (!quiet && !walking && location.hash !== "#" + next) history.replaceState(null, "", "#" + next);
    paint();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  const thumbImg = (id, alt) => { const im = h("img", { alt: alt || "", loading: "lazy", decoding: "async" }); urlOf(id, "thumb").then((u) => { if (u) im.src = u; else im.classList.add("gone"); }); return im; };

  function paintHead() {
    const box = $("#ae-head"), r = current(), list = rooms();
    const sel = h("select.ae-select", { "aria-label": "Exhibition", onchange: (e) => { S.set("current", e.target.value); paint(); } }, ...list.map((x) => h("option", { value: x.id, selected: r && x.id === r.id ? "" : null }, x.title)));
    const make = h("button.btn.quiet.small", { type: "button", id: "ae-new", onclick: () => { const nr = X.room({ title: `Exhibition ${rooms().length + 1}` }); S.set("rooms", rooms().concat(nr)); S.set("current", nr.id); paint(); const t = $("#ae-title"); if (t) { t.focus(); t.select(); } } }, "New exhibition");
    if (!r) { box.replaceChildren(h("p", null, "No exhibition yet. Make one, then hang pictures from this device in the order you want them walked."), make); return; }
    const title = h("input.ae-title", { id: "ae-title", maxlength: String(X.LIMIT.title), value: r.title, "aria-label": "Exhibition title" });
    title.addEventListener("change", () => { const v = X.clean(title.value, X.LIMIT.title); if (!v) { title.value = r.title; return; } putRoom({ ...rById(r.id), title: v }); paintHead(); });
    const st = h("textarea.ta.ae-statement", { rows: "2", maxlength: String(X.LIMIT.statement), placeholder: "A statement for the exhibition (optional)", "aria-label": "Exhibition statement" }); st.value = r.statement || "";
    st.addEventListener("change", () => putRoom({ ...rById(r.id), statement: X.clean(st.value, X.LIMIT.statement) }));
    const n = r.works.length, at = Math.min(r.walkAt || 0, Math.max(0, n - 1)), w = n ? wById(r.works[at]) : null;
    const walk = h("button.btn.ae-walkbtn", { type: "button", id: "ae-walk", disabled: n ? null : "", onclick: () => openWalk(r.id, null, true) }, n ? (at > 0 ? `Continue the walk at ${w ? `“${w.title}”` : "the next work"} (${at + 1} of ${n})` : `Walk the exhibition (${n} work${n === 1 ? "" : "s"})`) : "Hang pictures to walk the exhibition");
    box.replaceChildren(h("div.ae-hrow", null, list.length > 1 ? sel : null, make), title, st, h("div.ae-hrow", null, walk));
  }

  /* the sequence: the current exhibition in order */
  let fromOpen = false;   /* "Hang from the collection" stays open while you hang several */
  function paintSequence() {
    const box = $("#ae-sequence"), r = current();
    if (!r) { box.replaceChildren(); return; }
    const add = h("button.btn.small", { type: "button", id: "ae-add", onclick: () => openPicker(r.id) }, "Hang pictures from this device");
    const unhung = works().filter((w) => !r.works.includes(w.id));
    const fromColl = unhung.length ? h("details.glass.ae-from", { open: fromOpen ? "" : null, ontoggle: (e) => { fromOpen = e.target.open; } }, h("summary", null, `Hang from the collection (${unhung.length})`), h("div.ae-grid", null, ...unhung.map((w) => h("button.ae-tile", { type: "button", "data-work": w.id, onclick: () => { putRoom(X.hang(rById(r.id), [w.id])); paint(); toast(`Hung “${w.title}” at the end.`); } }, thumbImg(w.id), h("span", null, w.title))))) : null;
    if (!r.works.length) { box.replaceChildren(...[h("div.glass.ae-empty", null, h("p", null, "Nothing hung yet."), add), fromColl].filter(Boolean)); return; }
    box.replaceChildren(h("div.ae-hrow", null, add), h("ol.ae-seq", null, ...r.works.map((id, i) => {
      const w = wById(id) || { title: "A missing picture", missing: true };
      return h("li.glass.ae-item" + (i === (r.walkAt || 0) ? ".here" : "") + (w.missing ? ".missing" : ""), { "data-work": id },
        h("div.ae-thumb", null, w.missing ? h("span.fine", null, "Waiting for its file") : thumbImg(id, w.title), h("span.ae-n", null, String(i + 1))),
        h("div.ae-imain", null, h("b", null, w.title), h("span.fine", null, [w.maker, w.year, w.medium].filter(Boolean).join(" · ") || "No label yet"),
          h("div.ae-acts", null,
            h("button.btn.small", { type: "button", disabled: w.missing ? "" : null, onclick: () => openWalk(r.id, i, true) }, "Walk from here"),
            h("button.btn.quiet.small", { type: "button", "aria-label": `Move ${w.title} earlier`, disabled: i === 0 ? "" : null, onclick: () => { putRoom(X.move(rById(r.id), id, -1)); paint(); refocus(id, "earlier"); } }, "↑"),
            h("button.btn.quiet.small", { type: "button", "aria-label": `Move ${w.title} later`, disabled: i === r.works.length - 1 ? "" : null, onclick: () => { putRoom(X.move(rById(r.id), id, 1)); paint(); refocus(id, "later"); } }, "↓"),
            h("button.btn.quiet.small", { type: "button", onclick: () => { const before = rById(r.id); putRoom(X.unhang(before, id)); paint(); undoBar(`Took down “${w.title}”.`, () => { putRoom(before); paint(); }); } }, "Take down"))));
    })), ...(fromColl ? [fromColl] : []));
  }
  function refocus(id, dir) { const b = document.querySelector(`#ae-sequence [data-work="${id}"] button[aria-label$=" ${dir}"]`); if (b && !b.disabled) b.focus(); }

  /* the collection: every picture with its wall label */
  function paintCollection() {
    const box = $("#ae-collection"), r = current(), list = works().slice().reverse();
    const add = h("button.btn", { type: "button", id: "ae-addc", onclick: () => openPicker(null) }, "Add pictures from this device");
    box.replaceChildren(h("div.glass.ae-chead", null, h("p", null, list.length ? `${list.length} picture${list.length === 1 ? "" : "s"} in this browser` : "No pictures yet. They stay in this browser and are never uploaded."), add),
      h("ul.ae-coll", null, ...list.map((w) => {
        const hung = r && r.works.includes(w.id);
        const f = h("form.ae-label", { onsubmit: (e) => { e.preventDefault(); const fd = new FormData(e.target), patch = Object.fromEntries(fd.entries()); S.set("works", works().map((x) => (x.id === w.id ? X.label(x, patch) : x))); toast("Label saved."); paint(); } },
          ...[["title", "Title", X.LIMIT.title], ["maker", "Maker", X.LIMIT.maker], ["year", "Year", X.LIMIT.year], ["medium", "Medium", X.LIMIT.medium]].map(([k, l, n]) => h("label.f", null, l, h("input", { name: k, maxlength: String(n), value: w[k] || "" }))),
          h("label.f.wide", null, "Caption", h("textarea.ta", { name: "caption", rows: "3", maxlength: String(X.LIMIT.caption) }, w.caption || "")),
          h("div.ae-acts", null, h("button.btn.small", { type: "submit" }, "Save the label")));
        return h("li.glass.ae-work" + (w.missing ? ".missing" : ""), { "data-work": w.id },
          h("div.ae-thumb", null, w.missing ? h("span.fine", null, "Waiting for its file") : thumbImg(w.id, w.title)),
          h("div.ae-imain", null, h("b", null, w.title), h("span.fine", null, `${w.w && w.h ? `${w.w} × ${w.h}` : ""}${w.fileName ? ` · ${w.fileName}` : ""}`),
            h("div.ae-acts", null,
              r ? h("button.btn.quiet.small", { type: "button", onclick: () => { putRoom(hung ? X.unhang(rById(r.id), w.id) : X.hang(rById(r.id), [w.id])); paint(); } }, hung ? `Take down from “${r.title}”` : `Hang in “${r.title}”`) : null,
              w.missing ? h("button.btn.quiet.small", { type: "button", onclick: () => openPicker(null) }, "Open its file") : null,
              h("button.btn.quiet.small", { type: "button", onclick: () => removeWork(w) }, "Remove")),
            h("details.ae-labelbox", null, h("summary", null, "Wall label"), f)));
      })));
  }
  function removeWork(w) {
    const beforeW = works(), beforeR = rooms();
    S.set("works", beforeW.filter((x) => x.id !== w.id)); S.set("rooms", beforeR.map((r) => (r.works.includes(w.id) ? X.unhang(r, w.id) : r))); paint();
    let gone = false; const finish = () => { if (gone) return; gone = true; bar.remove(); if (!wById(w.id)) { delRec(w.id); for (const k of ["thumb", "full"]) { const u = urls.get(w.id + ":" + k); if (u) { URL.revokeObjectURL(u); urls.delete(w.id + ":" + k); } } } };
    const bar = undoBar(`Removed “${w.title}” from the collection and every exhibition.`, () => { gone = true; S.set("works", beforeW); S.set("rooms", beforeR); paint(); }, finish);
  }
  function undoBar(msg, undo, done) {
    const bar = h("div.ae-undo", { role: "status" }, h("span", null, msg), h("button.btn.small", { type: "button", onclick: () => { bar.remove(); undo(); } }, "Undo"));
    document.body.append(bar); setTimeout(() => { if (bar.isConnected) bar.remove(); if (done) done(); }, 9000); return bar;
  }
  function paint() { paintHead(); if (tab === "sequence") paintSequence(); else paintCollection(); }

  /* ---------- the walk: one work at a time, full screen ---------- */
  let walking = null;
  const wall = h("div.ae-wall", { role: "dialog", "aria-modal": "true", "aria-label": "The walk", hidden: "", tabindex: "-1" });
  const pic = h("img.ae-pic", { alt: "" }), plaque = h("div.ae-plaque", { "aria-live": "polite" }), count = h("p.ae-count");
  const prevB = h("button.ae-nav.prev", { type: "button", "aria-label": "Previous work", onclick: () => go(-1) }, "‹");
  const nextB = h("button.ae-nav.next", { type: "button", "aria-label": "Next work", onclick: () => go(1) }, "›");
  const infoB = h("button.btn.quiet.small.ae-info", { type: "button", "aria-pressed": "true", onclick: () => toggleLabel() }, "Label");
  const closeB = h("button.btn.quiet.small.ae-close", { type: "button", onclick: () => closeWalk() }, "Leave the walk");
  wall.append(h("div.ae-spot"), pic, prevB, nextB, plaque, h("div.ae-wtools", null, count, infoB, closeB));
  document.body.append(wall);
  let labelOn = true;
  try { labelOn = sessionStorage.getItem("prometheus.aesthetica.label") !== "off"; } catch (_) {}
  function toggleLabel(v) { labelOn = v == null ? !labelOn : v; wall.classList.toggle("no-label", !labelOn); infoB.setAttribute("aria-pressed", String(labelOn)); try { sessionStorage.setItem("prometheus.aesthetica.label", labelOn ? "on" : "off"); } catch (_) {} }
  async function show() {
    const r = rById(walking); if (!r || !r.works.length) { closeWalk(); return; }
    const at = Math.min(r.walkAt || 0, r.works.length - 1), id = r.works[at], w = wById(id) || { title: "A missing picture", missing: true };
    const u = w.missing ? null : await urlOf(id, "full");
    if (walking !== r.id) return;
    wall.classList.toggle("fade", !reduce()); pic.src = u || ""; pic.alt = w.title + (w.maker ? `, by ${w.maker}` : ""); pic.hidden = !u;
    plaque.replaceChildren(...[h("b", null, w.title), (w.maker || w.year) ? h("span", null, [w.maker, w.year].filter(Boolean).join(", ")) : null, w.medium ? h("span.fine", null, w.medium) : null, w.caption ? h("p", null, w.caption) : null, w.missing ? h("p.fine", null, "This picture waits for its file on this device.") : null].filter(Boolean));
    count.textContent = `${r.title} · ${at + 1} of ${r.works.length}`;
    prevB.disabled = at === 0; nextB.disabled = at === r.works.length - 1;
    const nx = r.works[at + 1]; if (nx) urlOf(nx, "full").then((nu) => { if (nu) { const pre = new Image(); pre.src = nu; } });
    requestAnimationFrame(() => wall.classList.remove("fade"));
  }
  function go(d) { const r = rById(walking); if (!r) return; const n = X.step(r, d); if (n === (r.walkAt || 0)) return; putRoom({ ...r, walkAt: n }); show(); }
  function openWalk(id, at, byHand) {
    const r = rById(id); if (!r || !r.works.length) return;
    putRoom({ ...r, walked: true, walkAt: at != null ? Math.max(0, Math.min(r.works.length - 1, at)) : r.walkAt || 0 });
    S.set("current", id); walking = id; wall.hidden = false; document.body.classList.add("ae-walking"); toggleLabel(labelOn);
    if (location.hash !== "#walk") history.replaceState(null, "", "#walk");
    if (byHand && wall.requestFullscreen && matchMedia("(pointer: coarse)").matches) wall.requestFullscreen().catch(() => {});
    show(); wall.focus({ preventScroll: true });
  }
  function closeWalk() {
    walking = null; wall.hidden = true; document.body.classList.remove("ae-walking");
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    history.replaceState(null, "", "#sequence"); switchTab("sequence");
    const b = $("#ae-walk"); if (b) b.focus({ preventScroll: true });
  }
  wall.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    else if (e.key === "Home") { e.preventDefault(); const r = rById(walking); if (r) { putRoom({ ...r, walkAt: 0 }); show(); } }
    else if (e.key === "End") { e.preventDefault(); const r = rById(walking); if (r) { putRoom({ ...r, walkAt: r.works.length - 1 }); show(); } }
    else if (e.key === "i" || e.key === "I") { e.preventDefault(); toggleLabel(); }
    else if (e.key === "Escape") { e.preventDefault(); closeWalk(); }
  });
  let sx = null; wall.addEventListener("pointerdown", (e) => { sx = e.pointerType === "mouse" ? null : [e.clientX, e.clientY]; }); wall.addEventListener("pointerup", (e) => { if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1); });
  document.addEventListener("fullscreenchange", () => { if (document.fullscreenElement) return; if (walking) wall.focus({ preventScroll: true }); else { const b = $("#ae-walk"); if (b) b.focus({ preventScroll: true }); } });

  /* ---------- export and import (exhibitions and labels, never the pictures) ---------- */
  $("#ae-export").addEventListener("click", () => {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(X.envelope(works(), rooms(), S.get("current", null)), null, 1)], { type: "application/json" })), download: `aesthetica-exhibitions-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#ae-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Aesthetica exhibitions file."); return; }
    const p = X.plan({ works: works(), rooms: rooms() }, file);
    if (p.error) { toast(p.error); return; }
    if (!p.addWorks.length && !p.addRooms.length) { toast("Everything in that file is already here."); return; }
    if (!confirm(`Add ${p.addRooms.length} exhibitions and ${p.addWorks.length} wall labels? The pictures wait for their files: open each one on this device and it hangs in place. The ${p.kept} exhibitions here are kept as they are.`)) return;
    S.set("works", works().concat(p.addWorks)); S.set("rooms", rooms().concat(p.addRooms)); paint(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash, r = current();
    if (hsh === "#walk") { if (r && r.works.length) { switchTab("sequence"); openWalk(r.id, null, false); } else { switchTab("sequence"); toast("Hang pictures first, then walk the exhibition."); } return; }
    if (walking) closeWalk();
    if (hsh === "#open") { switchTab("collection"); const b = $("#ae-addc"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); } }
    else if (hsh === "#collection") switchTab("collection");
    else { switchTab("sequence", !hsh); if (hsh) app.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.ae-room", { href: ref.href }, "The tessera workshop"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  if (!rooms().length) S.set("rooms", [X.room({ title: "My first exhibition" })]);
  window.AESTHETICA = { addFiles, openWalk, closeWalk, works, rooms, current, get walking() { return walking; }, thumb: (id) => urlOf(id, "thumb"), pick: () => { const r = current(); openPicker(r && r.id); }, label: (id, patch) => { S.set("works", works().map((w) => (w.id === id ? X.label(w, patch) : w))); paint(); } };
  route();
})();

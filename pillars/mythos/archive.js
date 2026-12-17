/* Read an owner-selected file in memory. Only the explicit append action writes.
   Deliberately keep incompatible collections and complete save envelopes out of PK.load.
   V4.2: any record with an id and words (a prompt, a transcript, a lore entry) can become the Living Table's draft
   (draft.js) without importing anything; reopen(source) asks for the file again, finds the record a turn names and
   checks its fingerprint. */
(function () {
  "use strict";
  const types = ["entries", "beats", "motifs"];
  const key = type => "prometheus.mythos." + type;
  function inspect(file) {
    const data = file?.schema === "mythos-private-archive/1" ? file :
      file?.pillar === "mythos" ? file.data : null;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw Error("Choose a Mythos export or private archive.");
    return data;
  }
  function plan(type, old, incoming) {
    if (!types.includes(type)) throw Error("Open this collection in its original editor.");
    const current = old === null ? [] : JSON.parse(old);
    const valid = row => row && typeof row.id === "string" && row.id.trim() &&
      typeof row[type === "motifs" ? "key" : "title"] === "string" &&
      (type !== "beats" || Number.isInteger(row.arc) && row.arc >= 0 && row.arc <= 4);
    for (const list of [current, incoming]) {
      if (!Array.isArray(list) || !list.every(valid) || new Set(list.map(x => x.id)).size !== list.length)
        throw Error("Unrecognized or duplicate records. No changes made.");
    }
    const ids = new Set(current.map(x => x.id));
    const extra = incoming.filter(x => !ids.has(x.id));
    return { extra, merged: current.concat(extra) };
  }
  /* The records in a file that can become a draft: an id and words. A repeated id is listed but can't be used,
     because a turn couldn't lead back to one of the two. */
  function draftable(data, DR) {
    const out = [];
    for (const [type, rows] of Object.entries(data)) {
      if (["original", "revision", "schema"].includes(type) || !Array.isArray(rows)) continue;
      const seen = new Map();
      for (const r of rows) if (r && typeof r.id === "string") seen.set(r.id, (seen.get(r.id) || 0) + 1);
      for (const r of rows) {
        if (!r || typeof r !== "object" || Array.isArray(r) || typeof r.id !== "string" || !r.id.trim()) continue;
        if (!DR.textOf(r).trim()) continue;
        out.push({ type, row: r, dup: seen.get(r.id) > 1 });
      }
    }
    return out;
  }
  if (typeof module === "object" && module.exports) { module.exports = { inspect, plan, draftable }; return; }
  if (typeof window === "object") window.MythosArchive = Object.freeze({ inspect, plan, draftable });
  if (typeof document === "undefined") return;
  const dialog = document.createElement("dialog");
  dialog.style.cssText = "width:min(46rem,94vw);max-height:85dvh;overflow:auto;background:#111523;color:#f6efe2;border:1px solid #947344;border-radius:18px;padding:24px;overflow-wrap:anywhere";
  dialog.innerHTML = '<form method="dialog"><button class="btn" style="float:right">Close</button></form><h2>Private archive</h2><p>Only missing IDs can be added. Existing versions stay on this device. Keep the file for recovery. A prompt, transcript or entry can also go to the Living Table as a draft; that copies nothing into Mythos.</p><p class="my-arch-check" role="status" hidden></p><div class="my-arch-list"></div><p class="my-arch-status" role="status"></p>';
  document.body.append(dialog);
  const list = dialog.querySelector(".my-arch-list"), status = dialog.querySelector(".my-arch-status"), check = dialog.querySelector(".my-arch-check");
  dialog.onclose = () => { list.replaceChildren(); status.textContent = ""; check.hidden = true; check.textContent = ""; };
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null) continue; if (k === "text") n.textContent = v; else if (k === "class") n.className = v; else n.setAttribute(k, v); }
    for (const c of kids) if (c != null) n.append(c);
    return n;
  }
  async function useAsDraft(type, row, fileName, btn) {
    const DR = window.MythosDraft;
    btn.disabled = true;
    try {
      const m = await DR.make(row, { origin: "archive", file: fileName, collection: type });
      if (m.error) { status.textContent = m.error; return; }
      const cur = DR.read(localStorage);
      if (cur.draft && (cur.draft.id !== m.draft.id || cur.draft.origin !== "archive") && !confirm(`Replace the draft from “${cur.draft.title}” with this one?`)) return;
      const w = DR.write(localStorage, m.draft, cur.damaged ? undefined : (cur.raw ?? null));
      if (!w.ok) { status.textContent = w.error; return; }
      dialog.close();
      const tab = document.querySelector('.tab[data-tab="table"]');
      if (tab) tab.click();
      window.dispatchEvent(new Event("mythos:draft"));
      if (window.PK && PK.toast) PK.toast(`“${m.draft.title}” is in the table's composer as a draft. Nothing was imported.`);
    } finally { btn.disabled = false; }
  }
  async function show(file, focus) {
    const data = inspect(JSON.parse(await file.text()));
    list.replaceChildren();
    const DR = window.MythosDraft;
    const byType = new Map();
    if (DR) for (const d of draftable(data, DR)) { if (!byType.has(d.type)) byType.set(d.type, []); byType.get(d.type).push(d); }
    let found = null;
    for (const [type, rows] of Object.entries(data)) {
      if (["original","revision","schema"].includes(type)) continue;
      const section = document.createElement("details"), name = document.createElement("summary");
      name.textContent = type + (Array.isArray(rows) ? " · " + rows.length : " · read only");
      section.append(name);
      const picks = byType.get(type) || [];
      if (picks.length) {
        const ul = el("ul", { class: "my-arch-rows", style: "list-style:none;padding:0;margin:8px 0;display:grid;gap:6px" });
        for (const d of picks) {
          const li = el("li", { "data-record": d.row.id, style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid #2c3350;border-radius:10px;padding:8px 10px" },
            el("b", { text: DR.titleOf(d.row) || d.row.id, style: "flex:1 1 14rem" }),
            el("span", { text: `${DR.textOf(d.row).length} characters` + (d.dup ? " · id repeats in this file" : ""), style: "opacity:.75;font-size:.85em" }));
          const b = el("button", { class: "btn quiet small", type: "button", text: "Use as a draft" });
          if (d.dup) { b.disabled = true; b.title = "Two records share this id, so a turn couldn't lead back to one of them."; }
          else b.onclick = () => useAsDraft(type, d.row, file.name, b);
          li.append(b);
          ul.append(li);
          if (focus && !found && d.row.id === focus.id && !d.dup) found = { li, section, row: d.row };
        }
        section.append(ul);
        section.open = true;   /* the records a player can use are shown, not folded away */
      }
      const body = document.createElement("pre");
      body.style.cssText = "white-space:pre-wrap;max-height:38vh;overflow:auto";
      body.textContent = JSON.stringify(rows, null, 2);
      section.append(picks.length ? el("details", null, el("summary", { text: "The records as saved" }), body) : body);
      if (types.includes(type)) {
        try {
          const before = localStorage.getItem(key(type));
          const {extra, merged} = plan(type, before, rows);
          const add = document.createElement("button");
          add.className = "btn"; add.disabled = !extra.length;
          add.textContent = extra.length ? "Add " + extra.length + " missing " + type : "All IDs already present";
          add.onclick = async () => {
            add.disabled = true;
            const save = () => {
              if (localStorage.getItem(key(type)) !== before) throw Error("Records changed. Reopen the file.");
              const raw = JSON.stringify(merged);
              localStorage.setItem(key(type), raw);
              if (localStorage.getItem(key(type)) !== raw) throw Error("Could not verify save. Check your archive.");
              status.textContent = "Added " + extra.length + " " + type + ". Existing records retained.";
              window.dispatchEvent(new CustomEvent("pk:store", {detail:{pillar:"mythos",k:type}}));
              window.dispatchEvent(new Event("mythos:archive"));
            };
            try { if (navigator.locks) await navigator.locks.request(key(type)+"#write", save); else save(); }
            catch (e) { status.textContent = e.message; }
          };
          section.append(add);
        } catch (e) { name.textContent += " · read only"; }
      }
      list.append(section);
    }
    if (focus) {
      check.hidden = false;
      if (!found) check.textContent = `This file has no record ${focus.id}. The turn keeps the words it was given; try the file it came from${focus.file ? ", " + focus.file : ""}.`;
      else {
        found.section.open = true;
        found.li.classList.add("my-found");
        found.li.style.borderColor = "#d4a25a";
        const sha = DR ? await DR.sha256(DR.textOf(found.row)) : null;
        check.textContent = !focus.sha || !sha ? `Found “${focus.title}” (record ${focus.id}).`
          : sha === focus.sha ? `Found “${focus.title}”. Its words are exactly the ones the turn was drafted from.`
          : `Found record ${focus.id}, but its words have changed since the turn was drafted. The turn keeps the earlier words.`;
        if (focus.file && file.name !== focus.file) check.textContent += ` (The turn came from ${focus.file}; this file is ${file.name}.)`;
      }
    }
    dialog.showModal();
    if (found) requestAnimationFrame(() => found.li.scrollIntoView({ block: "center" }));
  }
  async function pickAndShow(focus) {
    try {
      const file = await PK.pickFile();
      if (!file) return;
      await show(file, focus);
    } catch (e) { PK.toast("Cannot open archive. Check the file format."); }
  }
  document.getElementById("import").onclick = () => pickAndShow(null);
  /* From a turn's source chip: ask for the file again and find the record. Nothing is written. */
  function reopen(source) {
    if (window.PK && PK.toast) PK.toast(`Choose ${source.file || "the archive file"} to see “${source.title}”.`);
    return pickAndShow(source);
  }
  window.MythosArchive = Object.freeze({ inspect, plan, draftable, reopen, show });
})();

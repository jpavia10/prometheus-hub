/* Dionysia · Theatre (V4.2): curate a program, play a clip the owner chose from this device and come back to the same moment.
   Videos stay in this browser (IndexedDB prometheus-dionysia, by fingerprint), never uploaded. The program (clips, order, notes)
   and where each clip was left live in prometheus.dionysia.*; the playhead is saved every second while playing, on pause, on seek
   and when the page hides. Room actions: the silver screen #screen, the projector #open, the theatre masks #program. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const P = window.DIONYSIA_PROGRAM;
  const S = store("dionysia"), app = $("#app");
  const clips = () => S.list("clips"), order = () => { const o = S.get("order", []); return Array.isArray(o) ? o : []; };
  const heads = () => { const v = S.get("playheads", {}); return v && typeof v === "object" ? v : {}; };
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const byId = (id) => clips().find((c) => c.id === id);
  const inOrder = () => { const cs = clips(), o = [...new Set(order())].filter((id) => cs.some((c) => c.id === id)); for (const c of cs) if (!o.includes(c.id)) o.push(c.id); return o; };

  /* ---------- the video store ---------- */
  const DB = "prometheus-dionysia", CLIPS = "clips";
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      let r; try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(CLIPS)) r.result.createObjectStore(CLIPS, { keyPath: "id" }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || Error("IndexedDB refused")); r.onblocked = () => rej(Error("IndexedDB blocked"));
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  async function idb(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => { const t = d.transaction(CLIPS, mode), st = t.objectStore(CLIPS); let out; const q = fn(st); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || Error("aborted")); });
  }
  const getBlob = (id) => idb("readonly", (st) => st.get(id)).then((r) => (r ? r.blob : null)).catch(() => null);
  const putBlob = (id, blob) => idb("readwrite", (st) => st.put({ id, blob }));
  const delBlob = (id) => idb("readwrite", (st) => st.delete(id)).catch(() => {});

  /* ---------- opening a file ---------- */
  async function fingerprint(file) {
    const MB = 1 << 20, head = await file.slice(0, MB).arrayBuffer(), tail = file.size > MB ? await file.slice(file.size - MB).arrayBuffer() : new ArrayBuffer(0);
    const both = new Uint8Array(head.byteLength + tail.byteLength); both.set(new Uint8Array(head), 0); both.set(new Uint8Array(tail), head.byteLength);
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", both));
    return P.key([...d].map((b) => b.toString(16).padStart(2, "0")).join(""), file.size);
  }
  /* duration and a small poster frame from 10 % in, without keeping the video in memory */
  function probe(blob) {
    return new Promise((res) => {
      const v = document.createElement("video"), url = URL.createObjectURL(blob); let dur = null, settled = false;
      const end = (poster) => { if (settled) return; settled = true; URL.revokeObjectURL(url); v.removeAttribute("src"); v.load(); res({ duration: dur, poster }); };
      v.muted = true; v.preload = "metadata"; v.playsInline = true;
      v.onloadedmetadata = () => { dur = Number.isFinite(v.duration) ? v.duration : null; try { v.currentTime = Math.min(dur || 1, Math.max(0.5, (dur || 10) * 0.1)); } catch (_) { end(null); } };
      v.onseeked = () => { try { const c = document.createElement("canvas"), w = 192, hh = Math.round((w * (v.videoHeight || 9)) / (v.videoWidth || 16)); c.width = w; c.height = hh; c.getContext("2d").drawImage(v, 0, 0, w, hh); end(c.toDataURL("image/jpeg", 0.72)); } catch (_) { end(null); } };
      v.onerror = () => end(null); setTimeout(() => end(null), 8000);
      v.src = url;
    });
  }
  async function addFiles(files) {
    let added = 0, last = null;
    for (const f of files) {
      const ok = P.accept(f); if (ok.error) { toast(ok.error); continue; }
      if (clips().length >= P.LIMIT.clips) { toast(`The program holds up to ${P.LIMIT.clips} clips.`); break; }
      let id; try { id = await fingerprint(f); } catch (_) { toast("This browser couldn't read that file."); continue; }
      const here = byId(id);
      if (here && !here.missing) { toast(`"${here.title}" is already in the program.`); last = id; continue; }
      try { await putBlob(id, f); } catch (_) { toast("This browser has no room to keep that video. Remove a clip, or open a smaller file."); continue; }
      const meta = await probe(f);
      if (here && here.missing) {   /* an imported clip waiting for its file */
        S.set("clips", clips().map((c) => (c.id === id ? { ...c, missing: false, type: f.type, duration: c.duration || meta.duration, poster: meta.poster } : c)));
        toast(`"${here.title}" has its file again.`);
      } else {
        S.set("clips", clips().concat(P.clip({ id, name: f.name, type: f.type, size: f.size, duration: meta.duration, poster: meta.poster })));
        S.set("order", inOrder());   /* inOrder() puts a new clip at the end */
        added++;
      }
      last = id;
    }
    if (added) toast(added === 1 ? "Added to the program." : `${added} clips added to the program.`);
    paint();
    return last;
  }
  const picker = h("input", { type: "file", accept: "video/*,.mp4,.m4v,.webm,.mov,.ogv", multiple: "", hidden: "", id: "dy-pick", "aria-label": "Open video files" });
  picker.addEventListener("change", async () => { const files = [...picker.files]; picker.value = ""; const id = await addFiles(files); if (id && !now) load(id, { resume: true }); });
  document.body.append(picker);
  const openPicker = () => picker.click();

  /* ---------- tabs ---------- */
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Dionysia">
      <button class="tab" type="button" role="tab" data-tab="screen" aria-selected="true">The screen</button>
      <button class="tab" type="button" role="tab" data-tab="program" aria-selected="false">The program</button>
    </div>
    <section id="dy-screen" class="dy-pane" role="tabpanel" aria-label="The screen"></section>
    <section id="dy-program" class="dy-pane" role="tabpanel" aria-label="The program" hidden></section>`;
  let tab = "screen";
  let settled = false;   /* the tab a visit starts on is not written into the address, or a reload would land on the tools instead of the stage */
  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#dy-screen").hidden = next !== "screen"; $("#dy-program").hidden = next !== "program";
    if (settled && location.hash !== "#" + next) history.replaceState(null, "", "#" + next);
    if (next === "program") paintProgram();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  /* ---------- the screen ---------- */
  const video = h("video.dy-video", { controls: "", playsinline: "", preload: "metadata" });
  const title = h("h2.dy-title"), note = h("p.dy-note"), meta = h("p.fine.dy-meta"), resumeBox = h("div.dy-resume", { role: "status" }), upnext = h("p.fine.dy-next");
  const empty = h("div.dy-empty", null, h("p", null, "The program is empty. Open a video from this device to begin; it stays in this browser and is never uploaded."), h("button.btn", { type: "button", onclick: openPicker }, "Open a video"));
  $("#dy-screen").append(h("div.glass.dy-stagebox", null, h("div.dy-frame", null, video, empty)), h("div.glass.dy-info", null, title, note, meta, resumeBox, upnext));
  let now = null, url = null, lastSave = 0;
  function saveHead(force) {
    if (!now || !Number.isFinite(video.currentTime)) return;
    const t = performance.now(); if (!force && t - lastSave < 1000) return; lastSave = t;
    const hs = heads(); hs[now] = Math.round(video.currentTime * 10) / 10; S.set("playheads", hs);
    S.set("last", { id: now, t: hs[now], at: new Date().toISOString() });
  }
  async function load(id, { resume = true, play = false } = {}) {
    const c = byId(id); if (!c) return false;
    saveHead(true);
    if (c.missing) { showMissing(c); return false; }
    const blob = await getBlob(id);
    if (!blob) { S.set("clips", clips().map((x) => (x.id === id ? { ...x, missing: true } : x))); showMissing(byId(id)); return false; }
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob); now = id;
    empty.hidden = true; video.hidden = false;
    const at = resume ? P.resumeAt(heads()[id], c.duration) : 0;
    video.src = url;
    await new Promise((r) => { const ok = () => { video.removeEventListener("loadedmetadata", ok); r(); }; video.addEventListener("loadedmetadata", ok); setTimeout(r, 6000); });
    if (at > 0) { try { video.currentTime = at; } catch (_) {} }
    if (Number.isFinite(video.duration) && c.duration == null) S.set("clips", clips().map((x) => (x.id === id ? { ...x, duration: Math.round(video.duration * 10) / 10 } : x)));
    paintInfo(at);
    S.set("last", { id, t: at, at: new Date().toISOString() });
    if (play) video.play().catch(() => {});
    return true;
  }
  function showMissing(c) {
    now = null; video.removeAttribute("src"); video.load(); video.hidden = true; empty.hidden = false;
    empty.replaceChildren(h("p", null, `"${c.title}" needs its file on this device (${c.fileName || "a video"}). Open the same file and it comes back with its notes and its place.`), h("button.btn", { type: "button", onclick: openPicker }, "Open the file"));
    title.textContent = c.title; note.textContent = c.note || ""; meta.textContent = ""; resumeBox.replaceChildren(); upnext.textContent = "";
  }
  function paintInfo(at) {
    const c = byId(now); if (!c) return;
    title.textContent = c.title; note.textContent = c.note || ""; note.hidden = !c.note;
    const o = inOrder(), i = o.indexOf(c.id);
    meta.textContent = `${i + 1} of ${o.length} in the program · ${P.fmt(c.duration)}`;
    resumeBox.replaceChildren(...(at > 0 ? [h("span", null, `Resumed at ${P.fmt(at)}.`), h("button.btn.quiet.small", { type: "button", id: "dy-restart", onclick: () => { video.currentTime = 0; saveHead(true); resumeBox.replaceChildren(); } }, "Start from the beginning")] : []));
    const nx = P.next(o, c.id), n = nx && byId(nx);
    upnext.textContent = n ? `Up next: ${n.title}` : "The last clip in the program.";
  }
  video.addEventListener("timeupdate", () => saveHead(false));
  video.addEventListener("pause", () => saveHead(true));
  video.addEventListener("seeked", () => saveHead(true));
  video.addEventListener("ended", () => {
    saveHead(true);
    const nx = P.next(inOrder(), now);
    if (nx) load(nx, { resume: true, play: true }).then((ok) => { if (ok) toast(`Now playing: ${byId(nx).title}`); });
    else toast("That was the end of the program.");
  });
  window.addEventListener("pagehide", () => saveHead(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveHead(true); });
  function paintScreen() {
    const o = inOrder();
    if (!o.length) { now = null; video.hidden = true; empty.hidden = false; empty.replaceChildren(h("p", null, "The program is empty. Open a video from this device to begin; it stays in this browser and is never uploaded."), h("button.btn", { type: "button", onclick: openPicker }, "Open a video")); title.textContent = ""; note.textContent = ""; meta.textContent = ""; resumeBox.replaceChildren(); upnext.textContent = ""; return; }
    if (now && byId(now)) { paintInfo(0); return; }
    const last = S.get("last", null), id = last && byId(last.id) ? last.id : o[0];
    load(id, { resume: true });
  }

  /* ---------- the program ---------- */
  let undo = null;
  function paintProgram() {
    const box = $("#dy-program"), o = inOrder(), hs = heads();
    const add = h("button.btn", { type: "button", id: "dy-add", onclick: openPicker }, "Add a clip from this device");
    if (!o.length) { box.replaceChildren(h("div.glass.dy-empty2", null, h("p", null, "Nothing in the program yet."), add)); return; }
    const total = o.reduce((s, id) => s + ((byId(id) || {}).duration || 0), 0);
    box.replaceChildren(h("div.glass.dy-phead", null, h("p", null, `${o.length} clip${o.length === 1 ? "" : "s"} · ${P.fmt(total)} in all`), add),
      h("ol.dy-list", null, ...o.map((id, i) => {
        const c = byId(id), t = hs[id], dur = c.duration, pct = dur ? Math.min(100, Math.round(((P.done(t, dur) ? dur : t || 0) / dur) * 100)) : 0;
        const noteIn = h("textarea.ta.dy-noteinput", { rows: "2", maxlength: String(P.LIMIT.note), placeholder: "Why it's in the program (optional)", "aria-label": `Note for ${c.title}` }); noteIn.value = c.note || "";
        noteIn.addEventListener("change", () => { S.set("clips", clips().map((x) => (x.id === id ? { ...x, note: P.clean(noteIn.value, P.LIMIT.note) } : x))); if (now === id) paintInfo(0); });
        const titleIn = h("input.dy-titleinput", { maxlength: String(P.LIMIT.title), value: c.title, "aria-label": "Title" });
        titleIn.addEventListener("change", () => { const v = P.clean(titleIn.value, P.LIMIT.title); if (!v) { titleIn.value = c.title; return; } S.set("clips", clips().map((x) => (x.id === id ? { ...x, title: v } : x))); if (now === id) paintInfo(0); });
        return h("li.glass.dy-item" + (id === now ? ".now" : "") + (c.missing ? ".missing" : ""), { "data-clip": id },
          h("div.dy-thumb", { style: c.poster ? `background-image:url("${c.poster}")` : null }, h("span.dy-n", null, String(i + 1))),
          h("div.dy-imain", null, titleIn,
            h("p.fine", null, c.missing ? "Waiting for its file on this device" : `${P.fmt(dur)}${t && !P.done(t, dur) ? ` · left at ${P.fmt(t)}` : P.done(t, dur) ? " · watched" : ""}`),
            h("div.dy-bar", { role: "progressbar", "aria-label": "Watched", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct) }, h("span", { style: `width:${pct}%` })),
            noteIn,
            h("div.dy-acts", null,
              h("button.btn.small", { type: "button", onclick: () => { switchTab("screen"); load(id, { resume: true, play: !c.missing }); } }, c.missing ? "Find its file" : t && !P.done(t, dur) ? `Play from ${P.fmt(P.resumeAt(t, dur))}` : "Play"),
              h("button.btn.quiet.small", { type: "button", "aria-label": `Move ${c.title} up`, disabled: i === 0 ? "" : null, onclick: () => { S.set("order", P.move(o, id, -1)); paintProgram(); focusMove(id, "up"); } }, "↑"),
              h("button.btn.quiet.small", { type: "button", "aria-label": `Move ${c.title} down`, disabled: i === o.length - 1 ? "" : null, onclick: () => { S.set("order", P.move(o, id, 1)); paintProgram(); focusMove(id, "down"); } }, "↓"),
              h("button.btn.quiet.small", { type: "button", onclick: () => removeClip(id) }, "Remove"))));
      })));
  }
  function focusMove(id, dir) { const b = document.querySelector(`[data-clip="${id}"] button[aria-label$=" ${dir}"]`); if (b && !b.disabled) b.focus(); else { const o = document.querySelector(`[data-clip="${id}"] .dy-titleinput`); if (o) o.focus(); } }
  function removeClip(id) {
    const c = byId(id), o = inOrder(), at = o.indexOf(id), head = heads()[id];
    if (undo) undo.finish();
    S.set("clips", clips().filter((x) => x.id !== id)); S.set("order", o.filter((x) => x !== id));
    if (now === id) { video.pause(); now = null; }
    paintProgram(); paintScreen();
    const bar = h("div.dy-undo", { role: "status" }, h("span", null, `Removed "${c.title}".`));
    let gone = false;
    const finish = () => { if (gone) return; gone = true; bar.remove(); if (!byId(id)) delBlob(id); if (undo && undo.bar === bar) undo = null; };
    bar.append(h("button.btn.small", { type: "button", onclick: () => { gone = true; bar.remove(); undo = null; S.set("clips", clips().concat(c)); const oo = inOrder().filter((x) => x !== id); oo.splice(at, 0, id); S.set("order", oo); if (head != null) { const hs = heads(); hs[id] = head; S.set("playheads", hs); } paintProgram(); paintScreen(); } }, "Undo"));
    document.body.append(bar); undo = { bar, finish }; setTimeout(finish, 9000);
  }
  function paint() { if (tab === "program") paintProgram(); paintScreen(); }

  /* ---------- export and import (the program, never the videos) ---------- */
  $("#dy-export").addEventListener("click", () => {
    saveHead(true);
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(P.envelope(clips(), inOrder(), heads(), S.get("last", null)), null, 1)], { type: "application/json" })), download: `dionysia-program-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#dy-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't a Dionysia program file."); return; }
    const p = P.plan({ clips: clips(), order: inOrder() }, file);
    if (p.error) { toast(p.error); return; }
    if (!p.add.length) { toast("Every clip in that program is already here."); return; }
    if (!confirm(`Add ${p.add.length} clips to the program? They wait for their files: open each one on this device and it comes back with its notes and its place. The ${p.kept} already here are kept as they are.`)) return;
    S.set("clips", clips().concat(p.add)); S.set("order", p.order); S.set("playheads", { ...heads(), ...p.playheads }); paint(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash;
    if (hsh === "#program") switchTab("program");
    else if (hsh === "#open") { switchTab("program"); const b = $("#dy-add"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); } }
    else { switchTab("screen"); if (hsh) $("#dy-screen").scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.dy-room", { href: ref.href }, "The velvet circle"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  window.DIONYSIA = { addFiles, load, get now() { return now; }, video, clips, order: inOrder, heads };
  paintScreen(); route(); settled = true;
})();

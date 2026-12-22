/* Orpheus · Music room (V4.2): arrange a listening queue, play your own audio and come back to the selected track.
   Audio stays in this browser (IndexedDB prometheus-orpheus, by fingerprint), never uploaded. The queue (tracks and order), the
   selected track, its position and the repeat setting live in prometheus.orpheus.*; the position is saved every second while
   playing, on pause, seek and page hide. Playback takes the hub's shared "media" audio focus, so ambience elsewhere (Elysium)
   ducks under it. Lock-screen controls through the Media Session API. Room: the harp #play, the lute #open, the river #queue. */
(function () {
  "use strict";
  const { $, h, toast, store } = PK;
  const Q = window.ORPHEUS_QUEUE;
  const S = store("orpheus"), app = $("#app");
  const tracks = () => S.list("tracks"), rawOrder = () => { const o = S.get("order", []); return Array.isArray(o) ? o : []; };
  const pos = () => { const v = S.get("positions", {}); return v && typeof v === "object" ? v : {}; };
  const byId = (id) => tracks().find((c) => c.id === id);
  const order = () => { const cs = tracks(), o = [...new Set(rawOrder())].filter((id) => cs.some((c) => c.id === id)); for (const c of cs) if (!o.includes(c.id)) o.push(c.id); return o; };
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const repeat = () => S.get("repeat", "off");

  /* ---------- the audio store ---------- */
  const DB = "prometheus-orpheus", T = "tracks";
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      let r; try { r = indexedDB.open(DB, 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(T)) r.result.createObjectStore(T, { keyPath: "id" }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error || Error("IndexedDB refused")); r.onblocked = () => rej(Error("IndexedDB blocked"));
    });
    dbp.catch(() => { dbp = null; });
    return dbp;
  }
  async function idb(mode, fn) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(T, mode), st = t.objectStore(T); let out; const q = fn(st); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || Error("aborted")); }); }
  const getBlob = (id) => idb("readonly", (st) => st.get(id)).then((r) => (r ? r.blob : null)).catch(() => null);
  const putBlob = (id, blob) => idb("readwrite", (st) => st.put({ id, blob }));
  const delBlob = (id) => idb("readwrite", (st) => st.delete(id)).catch(() => {});

  /* ---------- opening files ---------- */
  async function fingerprint(file) {
    const MB = 1 << 20, head = await file.slice(0, MB).arrayBuffer(), tail = file.size > MB ? await file.slice(file.size - MB).arrayBuffer() : new ArrayBuffer(0);
    const both = new Uint8Array(head.byteLength + tail.byteLength); both.set(new Uint8Array(head), 0); both.set(new Uint8Array(tail), head.byteLength);
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", both));
    return { id: Q.key([...d].map((b) => b.toString(16).padStart(2, "0")).join(""), file.size), head: new Uint8Array(head) };
  }
  const durationOf = (blob) => new Promise((res) => { const a = document.createElement("audio"), u = URL.createObjectURL(blob); let done = false; const end = (v) => { if (done) return; done = true; URL.revokeObjectURL(u); a.removeAttribute("src"); res(v); }; a.preload = "metadata"; a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? a.duration : null); a.onerror = () => end(null); setTimeout(() => end(null), 8000); a.src = u; });
  async function addFiles(files) {
    let added = 0, last = null;
    for (const f of files) {
      const ok = Q.accept(f); if (ok.error) { toast(ok.error); continue; }
      if (tracks().length >= Q.LIMIT.tracks) { toast(`The queue holds up to ${Q.LIMIT.tracks} tracks.`); break; }
      let fp; try { fp = await fingerprint(f); } catch (_) { toast("This browser couldn't read that file."); continue; }
      const here = byId(fp.id);
      if (here && !here.missing) { toast(`"${here.title}" is already in the queue.`); last = fp.id; continue; }
      try { await putBlob(fp.id, f); } catch (_) { toast("This browser has no room to keep that file. Remove a track, or open a smaller one."); continue; }
      const duration = await durationOf(f), tg = Q.tags(fp.head);
      if (here && here.missing) { S.set("tracks", tracks().map((c) => (c.id === fp.id ? { ...c, missing: false, type: f.type, duration: c.duration || duration } : c))); toast(`"${here.title}" has its file again.`); }
      else { S.set("tracks", tracks().concat(Q.track({ id: fp.id, name: f.name, type: f.type, size: f.size, duration, tags: tg }))); S.set("order", order()); added++; }
      last = fp.id;
    }
    if (added) toast(added === 1 ? "Added to the queue." : `${added} tracks added to the queue.`);
    paint();
    return last;
  }
  const picker = h("input", { type: "file", accept: "audio/*,.mp3,.m4a,.aac,.ogg,.oga,.opus,.wav,.flac", multiple: "", hidden: "", id: "or-pick", "aria-label": "Open audio files" });
  picker.addEventListener("change", async () => { const files = [...picker.files]; picker.value = ""; const id = await addFiles(files); if (id && !cur) select(id, { resume: true }); });
  document.body.append(picker);
  const openPicker = () => picker.click();

  /* ---------- the player ---------- */
  const audio = new Audio(); audio.preload = "metadata";
  let cur = null, url = null, lastSave = 0, lease = null, seeking = false;
  const titleEl = h("h2.or-title"), artistEl = h("p.or-artist"), timeEl = h("span.or-time"), durEl = h("span.or-dur"), resumeEl = h("p.fine.or-resume", { role: "status" });
  const seek = h("input.or-seek", { type: "range", min: "0", max: "1000", step: "1", value: "0", "aria-label": "Position in the track" });
  const playBtn = h("button.btn.or-play", { type: "button", id: "or-playbtn", "aria-label": "Play", onclick: () => toggle() }, "Play");
  const prevBtn = h("button.btn.quiet.or-skip", { type: "button", "aria-label": "Previous track", onclick: () => skip(-1) }, "⏮");
  const nextBtn = h("button.btn.quiet.or-skip", { type: "button", "aria-label": "Next track", onclick: () => skip(1) }, "⏭");
  const repBtn = h("button.btn.quiet.small.or-rep", { type: "button", id: "or-repeat", onclick: () => { const r = { off: "all", all: "one", one: "off" }[repeat()]; S.set("repeat", r); paintRepeat(); } });
  const emptyP = h("div.or-empty", null, h("p", null, "The queue is empty. Open music from this device to begin; it stays in this browser and is never uploaded."), h("button.btn", { type: "button", onclick: openPicker }, "Open music"));
  const playerBox = h("div.glass.or-player", null, emptyP, h("div.or-now", null, titleEl, artistEl,
    h("div.or-seekrow", null, timeEl, seek, durEl), h("div.or-ctrls", null, prevBtn, playBtn, nextBtn, repBtn), resumeEl));
  function paintRepeat() { const r = repeat(); repBtn.textContent = r === "off" ? "Repeat: off" : r === "all" ? "Repeat: the queue" : "Repeat: this track"; repBtn.setAttribute("aria-pressed", String(r !== "off")); }
  function save(force) {
    if (!cur || !Number.isFinite(audio.currentTime)) return;
    const t = performance.now(); if (!force && t - lastSave < 1000) return; lastSave = t;
    const p = pos(); p[cur] = Math.round(audio.currentTime * 10) / 10; S.set("positions", p); S.set("selected", { id: cur, t: p[cur], at: new Date().toISOString() });
  }
  async function focusLease(on) {
    try {
      const F = await import(new URL("../../kit/audio-focus.mjs", document.baseURI).href), co = F.getSharedAudioFocus();
      if (on) { co.setMuted(false); if (!lease) lease = co.acquire({ ownerId: "orpheus", focusClass: "media" }); else lease.touchGesture(); }
      else if (lease) { lease.release(); lease = null; }
    } catch (_) { /* no shared focus */ }
  }
  async function select(id, { resume = true, play = false } = {}) {
    const c = byId(id); if (!c) return false;
    save(true);
    if (c.missing) { cur = null; audio.removeAttribute("src"); paintNow(c, 0, true); return false; }
    const blob = await getBlob(id);
    if (!blob) { S.set("tracks", tracks().map((x) => (x.id === id ? { ...x, missing: true } : x))); cur = null; paintNow(byId(id), 0, true); return false; }
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob); cur = id; audio.src = url;
    await new Promise((r) => { const ok = () => { audio.removeEventListener("loadedmetadata", ok); r(); }; audio.addEventListener("loadedmetadata", ok); setTimeout(r, 6000); });
    const at = resume ? Q.resumeAt(pos()[id], c.duration || audio.duration) : 0;
    if (at > 0) { try { audio.currentTime = at; } catch (_) {} }
    S.set("selected", { id, t: at, at: new Date().toISOString() });
    paintNow(c, at, false); paintQueue();
    if ("mediaSession" in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: c.title, artist: c.artist || "", album: "Orpheus" }); } catch (_) {} }
    if (play) { await focusLease(true); audio.play().catch(() => {}); }
    return true;
  }
  function paintNow(c, at, missing) {
    emptyP.hidden = !!c; playerBox.classList.toggle("has", !!c);
    if (!c) return;
    titleEl.textContent = c.title; artistEl.textContent = c.artist || ""; artistEl.hidden = !c.artist;
    durEl.textContent = Q.fmt(c.duration); timeEl.textContent = Q.fmt(at || 0);
    seek.value = c.duration ? String(Math.round(((at || 0) / c.duration) * 1000)) : "0"; seek.disabled = !!missing;
    resumeEl.replaceChildren(...(missing ? [h("span", null, `"${c.title}" needs its file on this device (${c.fileName}). `), h("button.btn.quiet.small", { type: "button", onclick: openPicker }, "Open the file")]
      : at > 0 ? [h("span", null, `Back at ${Q.fmt(at)}. `), h("button.btn.quiet.small", { type: "button", id: "or-restart", onclick: () => { audio.currentTime = 0; save(true); resumeEl.replaceChildren(); } }, "From the beginning")] : []));
    playBtn.disabled = !!missing;
  }
  async function toggle() { if (!cur) { const o = order(); if (o.length) await select((S.get("selected", null) || {}).id || o[0], { resume: true }); if (!cur) return; } if (audio.paused) { await focusLease(true); audio.play().catch(() => {}); } else audio.pause(); }
  async function skip(d) {
    const o = order(); if (!cur) return;
    if (d < 0 && audio.currentTime > 4) { audio.currentTime = 0; return; }
    const id = d > 0 ? Q.after(o, cur, repeat() === "one" ? "all" : repeat()) : Q.before(o, cur);
    if (id) select(id, { resume: false, play: !audio.paused });
  }
  audio.addEventListener("play", () => { playBtn.textContent = "Pause"; playBtn.setAttribute("aria-label", "Pause"); document.body.classList.add("or-playing"); paintQueue(); });
  audio.addEventListener("pause", () => { playBtn.textContent = "Play"; playBtn.setAttribute("aria-label", "Play"); document.body.classList.remove("or-playing"); save(true); paintQueue(); });
  audio.addEventListener("timeupdate", () => { if (!seeking && cur) { const c = byId(cur), d = (c && c.duration) || audio.duration; timeEl.textContent = Q.fmt(audio.currentTime); if (d) seek.value = String(Math.round((audio.currentTime / d) * 1000)); } save(false); });
  audio.addEventListener("seeked", () => save(true));
  audio.addEventListener("ended", () => {
    const p = pos(); p[cur] = 0; S.set("positions", p);
    const nx = Q.after(order(), cur, repeat());
    if (nx) select(nx, { resume: false, play: true }); else { focusLease(false); paintQueue(); }
  });
  seek.addEventListener("input", () => { seeking = true; const c = byId(cur); if (c && c.duration) timeEl.textContent = Q.fmt((seek.value / 1000) * c.duration); });
  seek.addEventListener("change", () => { seeking = false; const c = byId(cur), d = (c && c.duration) || audio.duration; if (d) audio.currentTime = (seek.value / 1000) * d; });
  window.addEventListener("pagehide", () => save(true));
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(true); });
  if ("mediaSession" in navigator) { try { navigator.mediaSession.setActionHandler("play", () => (window.ORPHEUS_ROOM && window.ORPHEUS_ROOM.mode ? window.ORPHEUS_ROOM.toggle() : toggle())); navigator.mediaSession.setActionHandler("pause", () => (window.ORPHEUS_ROOM && window.ORPHEUS_ROOM.mode ? window.ORPHEUS_ROOM.toggle() : audio.pause())); navigator.mediaSession.setActionHandler("previoustrack", () => skip(-1)); navigator.mediaSession.setActionHandler("nexttrack", () => skip(1)); } catch (_) {} }

  /* ---------- tabs ---------- */
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Orpheus">
      <button class="tab" type="button" role="tab" data-tab="play" aria-selected="true">Listening</button>
      <button class="tab" type="button" role="tab" data-tab="queue" aria-selected="false">The queue</button>
    </div>
    <section id="or-play" class="or-pane" role="tabpanel" aria-label="Listening"></section>
    <section id="or-queue" class="or-pane" role="tabpanel" aria-label="The queue" hidden></section>`;
  let tab = "play";
  let settled = false;   /* the tab a visit starts on is not written into the address, or a reload would land on the tools instead of the harp */
  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    $("#or-play").hidden = next !== "play"; $("#or-queue").hidden = next !== "queue";
    if (settled && location.hash !== "#" + next) history.replaceState(null, "", "#" + next);
    paintQueue();
  }
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  const upNext = h("ol.or-upnext");
  $("#or-play").append(playerBox, h("div.glass.or-nextbox", null, h("h2.or-h", null, "Up next"), upNext));

  /* ---------- the queue ---------- */
  let undo = null;
  function row(id, i, o, full) {
    const c = byId(id), on = id === cur, playing = on && !audio.paused;
    const main = h("button.or-pick", { type: "button", "aria-current": on ? "true" : null, onclick: () => select(id, { resume: true, play: !c.missing }) },
      h("span.or-num", null, playing ? "▶" : String(i + 1)), h("span.or-tt", null, h("b", null, c.title), c.artist ? h("small", null, c.artist) : null), h("span.or-d", null, c.missing ? "no file" : Q.fmt(c.duration)));
    if (!full) return h("li" + (on ? ".on" : ""), { "data-track": id }, main);
    return h("li.or-row" + (on ? ".on" : "") + (c.missing ? ".missing" : ""), { "data-track": id }, main, h("span.or-acts", null,
      h("button.btn.quiet.small", { type: "button", "aria-label": `Play ${c.title} next`, disabled: !cur || on ? "" : null, onclick: () => { S.set("order", Q.playNext(order(), cur, id)); paintQueue(); toast(`"${c.title}" plays next.`); } }, "Next"),
      h("button.btn.quiet.small", { type: "button", "aria-label": `Move ${c.title} up`, disabled: i === 0 ? "" : null, onclick: () => { S.set("order", Q.move(o, id, -1)); paintQueue(); refocus(id, "up"); } }, "↑"),
      h("button.btn.quiet.small", { type: "button", "aria-label": `Move ${c.title} down`, disabled: i === o.length - 1 ? "" : null, onclick: () => { S.set("order", Q.move(o, id, 1)); paintQueue(); refocus(id, "down"); } }, "↓"),
      h("button.btn.quiet.small", { type: "button", "aria-label": `Remove ${c.title}`, onclick: () => removeTrack(id) }, "×")));
  }
  function refocus(id, dir) { const b = document.querySelector(`#or-queue [data-track="${id}"] button[aria-label$=" ${dir}"]`); if (b && !b.disabled) b.focus(); else { const p = document.querySelector(`#or-queue [data-track="${id}"] .or-pick`); if (p) p.focus(); } }
  function paintQueue() {
    const o = order(), box = $("#or-queue");
    const i = cur ? o.indexOf(cur) : -1, rest = i >= 0 ? o.slice(i + 1).concat(repeat() === "all" ? o.slice(0, i) : []) : o;
    upNext.replaceChildren(...(rest.length ? rest.slice(0, 6).map((id, k) => row(id, o.indexOf(id), o, false)) : [h("li.or-none", null, o.length ? "Nothing after this track." : "Nothing yet.")]));
    const total = o.reduce((s, id) => s + ((byId(id) || {}).duration || 0), 0);
    box.replaceChildren(h("div.glass.or-qhead", null, h("p", null, o.length ? `${o.length} track${o.length === 1 ? "" : "s"} · ${Q.fmt(total)}` : "The queue is empty."), h("button.btn", { type: "button", id: "or-add", onclick: openPicker }, "Add music from this device")),
      ...(o.length ? [h("ol.glass.or-list", null, ...o.map((id, k) => row(id, k, o, true)))] : []));
  }
  function removeTrack(id) {
    const c = byId(id), o = order(), at = o.indexOf(id), p0 = pos()[id];
    if (undo) undo.finish();
    if (cur === id) { audio.pause(); const nx = Q.after(o, id, "off") || Q.before(o, id); cur = null; if (nx) select(nx, { resume: true }); else paintNow(null); }
    S.set("tracks", tracks().filter((x) => x.id !== id)); S.set("order", o.filter((x) => x !== id)); paintQueue();
    const bar = h("div.or-undo", { role: "status" }, h("span", null, `Removed "${c.title}".`)); let gone = false;
    const finish = () => { if (gone) return; gone = true; bar.remove(); if (!byId(id)) delBlob(id); if (undo && undo.bar === bar) undo = null; };
    bar.append(h("button.btn.small", { type: "button", onclick: () => { gone = true; bar.remove(); undo = null; S.set("tracks", tracks().concat(c)); const oo = order().filter((x) => x !== id); oo.splice(at, 0, id); S.set("order", oo); if (p0 != null) { const p = pos(); p[id] = p0; S.set("positions", p); } paintQueue(); } }, "Undo"));
    document.body.append(bar); undo = { bar, finish }; setTimeout(finish, 9000);
  }
  function paint() { paintQueue(); if (!cur) { const o = order(); if (!o.length) paintNow(null); } }

  /* ---------- export and import (the queue, never the audio) ---------- */
  $("#or-export").addEventListener("click", () => {
    save(true);
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(Q.envelope(tracks(), order(), S.get("selected", null)), null, 1)], { type: "application/json" })), download: `orpheus-queue-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a); a.click(); a.remove();
  });
  $("#or-import").addEventListener("click", async () => {
    const f = await PK.pickFile(); if (!f) return;
    let file; try { file = JSON.parse(await f.text()); } catch (_) { toast("That isn't an Orpheus queue file."); return; }
    const p = Q.plan({ tracks: tracks(), order: order() }, file);
    if (p.error) { toast(p.error); return; }
    if (!p.add.length) { toast("Every track in that queue is already here."); return; }
    if (!confirm(`Add ${p.add.length} tracks to the queue? They wait for their files: open each on this device and it comes back. The ${p.kept} already here are kept as they are.`)) return;
    S.set("tracks", tracks().concat(p.add)); S.set("order", p.order); paint(); toast("Imported. Nothing already here was replaced.");
  });

  /* ---------- arriving ---------- */
  function route() {
    const hsh = location.hash;
    if (hsh === "#queue") switchTab("queue");
    else if (hsh === "#open") { switchTab("queue"); const b = $("#or-add"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); } }
    else { switchTab("play"); if (hsh) { playerBox.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" }); if (!playBtn.disabled) playBtn.focus({ preventScroll: true }); } }
  }
  window.addEventListener("hashchange", route);
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.origin === location.origin && /\/city-atlas\/interiors\//.test(ref.pathname)) {
      const bar = document.querySelector(".bar");
      if (bar) bar.insertBefore(h("a.back.or-room", { href: ref.href }, "The harp terrace"), bar.querySelector(".back"));
    }
  } catch (_) { /* no referrer */ }
  window.ORPHEUS = { addFiles, select, audio, get cur() { return cur; }, tracks, order, pos, get lease() { return !!lease; } };
  paintRepeat();
  (async () => { const sel = S.get("selected", null), o = order(); if (o.length) await select(sel && byId(sel.id) ? sel.id : o[0], { resume: true }); else paintNow(null); paintQueue(); route(); settled = true; })();
})();

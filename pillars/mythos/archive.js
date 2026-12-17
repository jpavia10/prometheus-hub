/* Read an owner-selected file in memory. Only the explicit append action writes.
   Deliberately keep incompatible collections and complete save envelopes out of PK.load. */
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
  window.MythosArchive = Object.freeze({ inspect, plan });
  if (typeof document === "undefined") return;
  const dialog = document.createElement("dialog");
  dialog.style.cssText = "width:min(46rem,94vw);max-height:85dvh;overflow:auto;background:#111523;color:#f6efe2;border:1px solid #947344;border-radius:18px;padding:24px;overflow-wrap:anywhere";
  dialog.innerHTML = '<form method="dialog"><button class="btn" style="float:right">Close</button></form><h2>Private archive</h2><p>Only missing IDs can be added. Existing versions stay on this device. Keep the file for recovery. Use the Living Table to manage worlds.</p><div></div><p role="status"></p>';
  document.body.append(dialog);
  const list = dialog.querySelector("div"), status = dialog.querySelector('[role="status"]');
  dialog.onclose = () => { list.replaceChildren(); status.textContent = ""; };
  document.getElementById("import").onclick = async () => {
    try {
      const file = await PK.pickFile();
      if (!file) return;
      const data = inspect(JSON.parse(await file.text()));
      list.replaceChildren();
      for (const [type, rows] of Object.entries(data)) {
        if (["original","revision","schema"].includes(type)) continue;
        const section = document.createElement("details"), name = document.createElement("summary");
        name.textContent = type + (Array.isArray(rows) ? " · " + rows.length : " · read only");
        section.append(name);
        const body = document.createElement("pre");
        body.style.cssText = "white-space:pre-wrap;max-height:38vh;overflow:auto";
        body.textContent = JSON.stringify(rows, null, 2);
        section.append(body);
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
      dialog.showModal();
    } catch (e) { PK.toast("Cannot open archive. Check the file format."); }
  };
})();

/* Mythos · the Living Table (V4.1 31-MYTHOS-08, with the 31-MYTHOS-01 world editor).
   A phone-first play surface over table-engine.js: one story column with a persistent action bar on the phone, the world's
   fields in a sheet; on a wide screen worlds, story and fields side by side. Offline and deterministic: no network, no model.
   Every turn is previewed, then confirmed; the page only ever shows the last saved revision. All user text is set with
   textContent. Mounted into #my-pane-table, which app.js shows as the "Living Table" tab (#table). */
(function () {
  "use strict";
  const E = window.MYTHOS_WORLD, pane = document.getElementById("my-pane-table");
  if (!E || !pane) return;
  let store;
  try { store = E.createStore(window.localStorage); } catch (_) { store = null; }
  /* A full-deck restore can put back the saved worlds without the save ledger's last mark; a fresh page load takes them as current. */
  if (store && store.adopt) store.adopt().catch(() => {});

  /* ---------- tiny DOM helpers ---------- */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
    return n;
  }
  const $ = (s, r = pane) => r.querySelector(s);
  const show = (v) => (typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));
  const narrow = () => window.matchMedia("(max-width: 899px)").matches;
  const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- state: `world` is always the last saved revision ---------- */
  let world = null, proposal = null, creating = false, failed = null, sheet = false, busy = false;

  /* ---------- skeleton (no user data in these strings) ---------- */
  pane.innerHTML = `
  <div class="lt" data-mode="empty">
    <div class="lt-backdrop" aria-hidden="true"><i class="lt-art"></i><i class="lt-glow"></i><i class="lt-mist"></i></div>
    <aside class="lt-nav" aria-label="Worlds on this device">
      <h2 class="lt-h">Worlds</h2>
      <ul class="lt-worlds"></ul>
      <button class="btn quiet small lt-new" type="button" data-act="new">New blank world</button>
      <details class="lt-help">
        <summary>How to write a turn</summary>
        <p>Write what happens. Separate changes with a semicolon. Everything else is the story.</p>
        <ul>
          <li><code>Torches -1</code> or <code>gain 2 Gold</code></li>
          <li><code>Weather = Fog</code> or <code>set Place to the Chapel</code></li>
          <li><code>toggle Bell rung</code></li>
          <li><code>go to the Drowned Chapel</code> (when the world has one place field)</li>
          <li><code>fact: The tide answers lies</code></li>
          <li><code>roll d20+2 vs 12 then Gold +5 else Health -2</code></li>
        </ul>
        <p>You see the result before anything is saved. Dice are fixed per turn, so cancelling won't reroll.</p>
      </details>
    </aside>
    <section class="lt-story" aria-label="The story">
      <header class="lt-head">
        <p class="lt-kicker"></p>
        <h2 class="lt-title"></h2>
        <p class="lt-premise"></p>
        <div class="lt-meta">
          <span class="lt-save" role="status" aria-live="polite"></span>
          <button class="lt-world-btn" type="button" data-act="sheet" aria-haspopup="dialog" aria-expanded="false">Fields &amp; cast</button>
        </div>
      </header>
      <div class="lt-alert" role="alert" hidden></div>
      <div class="lt-create" hidden></div>
      <ol class="lt-chron" aria-label="Chronicle"></ol>
      <div class="lt-compose">
        <div class="lt-proposal" hidden></div>
        <div class="lt-chips" role="group" aria-label="Quick changes"></div>
        <form class="lt-form" novalidate>
          <label class="lt-sr" for="lt-action">What happens next?</label>
          <textarea id="lt-action" class="lt-input" rows="1" maxlength="1000" placeholder="What happens next?" autocomplete="off" enterkeyhint="go"></textarea>
          <div class="lt-acts">
            <button class="btn quiet small lt-undo" type="button" data-act="undo">Undo</button>
            <button class="btn lt-go" type="submit">Preview</button>
          </div>
        </form>
      </div>
    </section>
    <div class="lt-scrim" data-act="close" hidden></div>
    <aside class="lt-inspect" aria-label="World state" tabindex="-1">
      <div class="lt-sheet-top"><h2 class="lt-h">The world</h2><button class="btn quiet small lt-close" type="button" data-act="close">Close</button></div>
      <section class="lt-sec"><h3 class="lt-h3">State</h3><ul class="lt-fields"></ul><p class="lt-none lt-fields-none">No fields yet. Add one below.</p></section>
      <section class="lt-sec"><h3 class="lt-h3">Facts</h3><ul class="lt-facts"></ul></section>
      <section class="lt-sec"><h3 class="lt-h3">Cast</h3><ul class="lt-cast"></ul></section>
      <details class="lt-sec lt-define"><summary class="lt-h3">Add a field</summary><div class="lt-addfield"></div></details>
      <details class="lt-sec lt-define"><summary class="lt-h3">Add a character</summary>
        <form class="lt-addchar lt-grid" novalidate>
          <label>Name<input name="name" maxlength="80" required></label>
          <label class="wide">Facts, one per line<textarea name="facts" rows="2" maxlength="2000"></textarea></label>
          <button class="btn small" type="submit">Add character</button><p class="lt-err" role="alert"></p>
        </form>
      </details>
      <details class="lt-sec lt-define lt-file"><summary class="lt-h3">This world</summary>
        <form class="lt-rename lt-grid" novalidate>
          <label class="wide">Name<input name="name" maxlength="160" required></label>
          <label class="wide">Premise<textarea name="premise" rows="2" maxlength="2000"></textarea></label>
          <button class="btn small" type="submit">Save name</button><p class="lt-err" role="alert"></p>
        </form>
        <div class="lt-filebtns">
          <button class="btn quiet small" type="button" data-act="export">Export world</button>
          <button class="btn quiet small" type="button" data-act="import">Import a world</button>
          <button class="btn quiet small lt-danger" type="button" data-act="delete">Delete world</button>
        </div>
      </details>
      <section class="lt-sec lt-sheet-worlds"><h3 class="lt-h3">Worlds on this device</h3><ul class="lt-worlds"></ul>
        <button class="btn quiet small" type="button" data-act="new">New blank world</button></section>
      <p class="lt-fine">Offline table. No AI, no account, nothing leaves this browser. Worlds stay separate from the canon above.</p>
    </aside>
  </div>`;
  const root = $(".lt"), input = $("#lt-action"), chron = $(".lt-chron"), prop = $(".lt-proposal"), alertBox = $(".lt-alert");

  /* ---------- the creation form (MYTHOS-01) ---------- */
  function fieldRow(values = {}) {
    const type = el("select", { name: "type", "aria-label": "Type" },
      ...[["int", "Whole number"], ["number", "Number"], ["string", "Text"], ["boolean", "Yes / no"], ["enum", "Choice"]].map(([v, t]) => el("option", { value: v, text: t })));
    type.value = values.type || "int";
    const row = el("fieldset", { class: "lt-frow" },
      el("legend", { class: "lt-sr", text: "Field" }),
      el("label", null, "Label", el("input", { name: "label", maxlength: "40", placeholder: "Torches", value: values.label || "" })),
      el("label", null, "Type", type),
      el("label", null, "Starts at", el("input", { name: "default", maxlength: "500", placeholder: "3", value: values.default || "" })),
      el("label", { class: "lt-num" }, "Min", el("input", { name: "min", inputmode: "decimal", placeholder: "0", value: values.min || "" })),
      el("label", { class: "lt-num" }, "Max", el("input", { name: "max", inputmode: "decimal", placeholder: "none", value: values.max || "" })),
      el("label", { class: "lt-opt" }, "Options", el("input", { name: "options", maxlength: "600", placeholder: "Clear, Fog, Storm", value: values.options || "" })),
      el("button", { class: "btn quiet small lt-x", type: "button", "aria-label": "Remove this field", onclick: () => row.remove() }, "Remove"));
    const sync = () => { row.dataset.type = type.value; const d = row.querySelector('[name="default"]'); d.placeholder = { int: "3", number: "1.5", string: "The Salt Stair", boolean: "no", enum: "first option" }[type.value]; };
    type.addEventListener("change", sync); sync();
    return row;
  }
  const readRow = (r) => Object.fromEntries(["label", "type", "default", "min", "max", "options"].map((k) => [k, (r.querySelector(`[name="${k}"]`) || {}).value]));
  function renderCreate() {
    const box = $(".lt-create");
    box.replaceChildren();
    const rows = el("div", { class: "lt-frows" });
    const err = el("ul", { class: "lt-errs", role: "alert" });
    const form = el("form", { class: "lt-newworld", novalidate: true },
      el("p", { class: "lt-kicker", text: "A blank world" }),
      el("h2", { class: "lt-title", text: "Set the table" }),
      el("p", { class: "lt-lede", text: "Start empty. Name the world, then add the things your story keeps track of: a number, a place, a choice, a yes or no. Nothing is prefilled." }),
      el("label", { class: "lt-big" }, "World name", el("input", { name: "name", maxlength: "160", required: true, placeholder: "The Drowned Bell" })),
      el("label", { class: "lt-big" }, "Premise (optional)", el("textarea", { name: "premise", rows: "2", maxlength: "2000", placeholder: "What is true here before the first turn?" })),
      el("h3", { class: "lt-h3", text: "Fields" }), rows,
      el("button", { class: "btn quiet small", type: "button", onclick: () => { const r = fieldRow(); rows.append(r); r.querySelector("input").focus(); } }, "Add a field"),
      el("h3", { class: "lt-h3", text: "A character (optional)" }),
      el("div", { class: "lt-grid" },
        el("label", null, "Name", el("input", { name: "cname", maxlength: "80", placeholder: "Ione" })),
        el("label", { class: "wide" }, "Facts, one per line", el("textarea", { name: "cfacts", rows: "2", maxlength: "2000", placeholder: "The last ferryman" }))),
      err,
      el("div", { class: "lt-acts" },
        world ? el("button", { class: "btn quiet", type: "button", onclick: () => { creating = false; render(); } }, "Cancel") : null,
        el("button", { class: "btn", type: "submit" }, "Create world")));
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const r = E.createWorld({ name: fd.get("name"), premise: fd.get("premise"), fields: [...rows.children].map(readRow),
        characters: [{ name: fd.get("cname"), facts: fd.get("cfacts") }] });
      err.replaceChildren(...(r.ok ? [] : r.errors.slice(0, 6).map((x) => el("li", { text: x }))));
      if (!r.ok) { err.firstChild && err.scrollIntoView({ block: "nearest" }); return; }
      if (!store) { err.append(el("li", { text: "This browser won't save here." })); return; }
      serial(() => store.saveSerial(r.world, 0)).then((s) => {
        if (!s.ok) { err.append(el("li", { text: s.error })); return; }
        store.setActive(r.world.id);
        world = r.world; creating = false; proposal = null; failed = null;
        render(); say(`${world.name} is ready. Write the first turn.`); input.focus();
      });
    });
    box.append(form);
  }

  /* ---------- the chronicle ---------- */
  function changeChip(c, undo) {
    const up = typeof c.from === "number" && typeof c.to === "number" ? (c.to > c.from ? "up" : "down") : "set";
    return el("li", { class: "lt-chg lt-" + up + (undo ? " lt-back" : "") },
      el("span", { class: "lt-chg-l", text: c.label }), el("span", { class: "lt-chg-f", text: show(c.from) }),
      el("span", { class: "lt-arrow", "aria-label": "to", text: "→" }), el("b", { text: show(c.to) }));
  }
  function diceView(r) {
    return el("div", { class: "lt-roll" + (r.outcome ? " lt-" + r.outcome : "") },
      el("span", { class: "lt-roll-e", text: "Roll " + r.expr }),
      el("span", { class: "lt-dice", "aria-label": "Dice " + r.dice.join(", ") }, ...r.dice.map((d) => el("i", { class: "lt-die", text: String(d) }))),
      el("span", { class: "lt-roll-t", text: "= " + r.total }),
      r.vs != null ? el("span", { class: "lt-roll-o", text: (r.outcome === "success" ? "Success" : "Failure") + " vs " + r.vs }) : null);
  }
  function turnBody(e) {
    return [
      e.narration ? el("p", { class: "lt-prose", text: e.narration.replace(/([^.!?…"”])$/, "$1.") }) : null,
      ...(e.rolls || []).map(diceView),
      e.changes && e.changes.length ? el("ul", { class: "lt-chgs", "aria-label": "Changes" }, ...e.changes.map((c) => changeChip(c))) : null,
      ...(e.factsAdded || []).map((f) => el("p", { class: "lt-fact" }, el("span", { text: "New truth" }), f)),
    ].filter(Boolean);
  }
  function renderChronicle() {
    chron.replaceChildren();
    if (!world) return;
    const undone = new Map(world.log.filter((e) => e.kind === "undo").map((e) => [e.undoes, e.rev]));
    for (const e of world.log) {
      if (e.kind === "turn") {
        const by = undone.get(e.rev);
        chron.append(el("li", { class: "lt-turn" + (by ? " lt-undone" : ""), "data-rev": e.rev },
          el("p", { class: "lt-tk" }, el("span", { text: "Turn " + e.turn }), by ? el("em", { text: "undone" }) : null),
          ...turnBody(e),
          !e.narration && !(e.changes || []).length && !(e.rolls || []).length && !(e.factsAdded || []).length ? el("p", { class: "lt-prose", text: e.action }) : null));
      } else if (e.kind === "edit") {
        chron.append(el("li", { class: "lt-note" + (undone.get(e.rev) ? " lt-undone" : ""), "data-rev": e.rev }, el("span", { text: "Set by hand" }), el("ul", { class: "lt-chgs" }, ...e.changes.map((c) => changeChip(c)))));
      } else if (e.kind === "undo") {
        const t = world.log.find((x) => x.rev === e.undoes);
        chron.append(el("li", { class: "lt-note lt-undo-note", "data-rev": e.rev }, el("span", { text: "Undid " + (t && t.kind === "turn" ? "turn " + t.turn : "a hand edit") }),
          e.changes.length ? el("ul", { class: "lt-chgs" }, ...e.changes.map((c) => changeChip(c, true))) : null,
          e.factsRemoved && e.factsRemoved.length ? el("p", { class: "lt-fine", text: "Took back: " + e.factsRemoved.join("; ") }) : null));
      } else if (e.note === "World created") {
        chron.append(el("li", { class: "lt-open", "data-rev": e.rev },
          el("p", { class: "lt-tk", text: "The table is set" }),
          el("p", { class: "lt-prose", text: world.premise || "An empty world. Say what is true, then play." }),
          world.turns === 0 ? el("p", { class: "lt-fine", text: "Try: “I step onto the causeway; Torches -1”, or tap a quick change below." }) : null));
      } else chron.append(el("li", { class: "lt-note", "data-rev": e.rev }, el("span", { text: e.note })));
    }
  }

  /* ---------- fields, facts, cast (with direct edits) ---------- */
  function editor(f) {
    let ctl;
    if (f.type === "boolean") ctl = el("select", { name: "v" }, el("option", { value: "yes", text: "Yes" }), el("option", { value: "no", text: "No" }));
    else if (f.type === "enum") ctl = el("select", { name: "v" }, ...f.options.map((o) => el("option", { value: o, text: o })));
    else ctl = el("input", { name: "v", inputmode: f.type === "string" ? "text" : "decimal", maxlength: "500" });
    ctl.value = f.type === "boolean" ? (world.values[f.id] ? "yes" : "no") : String(world.values[f.id]);
    ctl.setAttribute("aria-label", "New value for " + f.label);
    const err = el("p", { class: "lt-err", role: "alert" });
    const form = el("form", { class: "lt-edit", novalidate: true }, ctl,
      el("button", { class: "btn small", type: "submit" }, "Save"),
      el("button", { class: "btn quiet small", type: "button", onclick: () => renderInspector() }, "Cancel"), err);
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const p = E.proposeEdit(world, f.id, ctl.value);
      if (!p.ok) { err.textContent = p.errors[0]; ctl.focus(); return; }
      apply(p).then((r) => {
        if (r) { renderInspector(); say(`${f.label} is now ${show(world.values[f.id])}.`); }
        else err.textContent = failed ? failed.error : "Not saved.";
      });
    });
    return form;
  }
  function renderInspector() {
    const fl = $(".lt-fields");
    fl.replaceChildren();
    $(".lt-fields-none").hidden = !!(world && world.fields.length);
    if (!world) return;
    for (const f of world.fields) {
      const meta = { int: "whole number", number: "number", string: "text", boolean: "yes / no", enum: "choice" }[f.type]
        + (f.min != null || f.max != null ? ` · ${f.min != null ? f.min : "…"} to ${f.max != null ? f.max : "…"}` : "");
      const li = el("li", { class: "lt-field lt-t-" + f.type, "data-field": f.id },
        el("span", { class: "lt-fl", text: f.label }),
        el("span", { class: "lt-fv", text: show(world.values[f.id]) }),
        el("span", { class: "lt-fm", text: meta }),
        el("span", { class: "lt-fb" },
          el("button", { class: "lt-link", type: "button", "aria-label": "Edit " + f.label, onclick: () => { if (!li.querySelector(".lt-edit")) li.append(editor(f)); li.querySelector(".lt-edit [name=v]").focus(); } }, "Edit"),
          el("button", { class: "lt-link lt-danger", type: "button", "aria-label": "Remove the field " + f.label, onclick: () => {
            if (!window.confirm(`Remove the field “${f.label}” from ${world.name}? Its value goes too. Turns already played stay in the chronicle.`)) return;
            defineChange({ op: "removeField", id: f.id }, `Removed ${f.label}.`);
          } }, "Remove")));
      if (typeof f.min === "number" && typeof f.max === "number" && (f.type === "int" || f.type === "number")) {
        const pct = f.max === f.min ? 100 : Math.round(((world.values[f.id] - f.min) / (f.max - f.min)) * 100);
        li.append(el("span", { class: "lt-meter", "aria-hidden": "true" }, el("i", { style: `width:${Math.max(0, Math.min(100, pct))}%` })));
      }
      fl.append(li);
    }
    const facts = $(".lt-facts");
    facts.replaceChildren(...(world.facts.length ? world.facts.map((f) => el("li", { text: f })) : [el("li", { class: "lt-none", text: "None yet. Write “fact: …” in a turn." })]));
    const cast = $(".lt-cast");
    cast.replaceChildren(...(world.characters.length ? world.characters.map((c) => el("li", { class: "lt-char" },
      el("b", { text: c.name }), c.facts.length ? el("ul", null, ...c.facts.map((x) => el("li", { text: x }))) : null,
      el("button", { class: "lt-link lt-danger", type: "button", "aria-label": "Remove " + c.name, onclick: () => {
        if (window.confirm(`Remove ${c.name} from ${world.name}?`)) defineChange({ op: "removeCharacter", id: c.id }, `Removed ${c.name}.`);
      } }, "Remove"))) : [el("li", { class: "lt-none", text: "No characters. Add one below if you like." })]));
    const add = $(".lt-addfield");
    if (!add.firstChild) {
      const row = fieldRow(), err = el("p", { class: "lt-err", role: "alert" });
      const form = el("form", { class: "lt-addform", novalidate: true }, row, el("button", { class: "btn small", type: "submit" }, "Add field"), err);
      row.querySelector(".lt-x").remove();
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        defineChange({ op: "addField", field: readRow(row) }).then((r) => {
          if (r && r.ok) { row.querySelectorAll("input").forEach((i) => { i.value = ""; }); err.textContent = ""; say(`Added ${world.fields[world.fields.length - 1].label}.`); }
          else err.textContent = r ? r.error : (failed && failed.error) || "Not saved.";
        });
      });
      add.append(form);
    }
    const rn = $(".lt-rename");
    rn.elements.name.value = world.name; rn.elements.premise.value = world.premise;
  }
  function defineChange(change, msg) {
    if (busy) return Promise.resolve({ ok: false, error: "Still saving the last change." });
    const r = E.define(world, world.rev, change);
    if (!r.ok) return Promise.resolve(r);
    return save(r.world, world.rev).then((ok) => {
      if (!ok) return { ok: false, error: failed ? failed.error : "Not saved." };
      if (msg) say(msg);
      render();
      return r;
    });
  }

  /* ---------- worlds on this device ---------- */
  function renderWorlds() {
    const l = store ? store.list() : { ok: false, worlds: [], error: "This browser won't save here." };
    for (const ul of pane.querySelectorAll(".lt-worlds")) {
      ul.replaceChildren(...l.worlds.map((w) => el("li", null, el("button", { class: "lt-wbtn" + (world && w.id === world.id ? " on" : ""), type: "button", "aria-current": world && w.id === world.id ? "true" : null,
        onclick: () => open(w.id) }, el("b", { text: w.name }), el("span", { text: `${w.turns} turn${w.turns === 1 ? "" : "s"} · revision ${w.rev}` })))));
      if (!l.ok) ul.append(el("li", { class: "lt-err", text: l.error }));
      for (const d of l.damaged || []) ul.append(el("li", { class: "lt-err", text: `${d.name || "A world"} can't be opened: ${d.error}` }));
    }
  }

  /* ---------- quick changes ---------- */
  function renderChips() {
    const box = $(".lt-chips");
    box.replaceChildren();
    if (!world) return;
    const chips = [];
    const place = E.placeField(world);
    for (const f of world.fields) {
      const v = world.values[f.id];
      if (f.type === "int" || f.type === "number") { chips.push(`${f.label} -1`, `${f.label} +1`); }
      else if (f.type === "boolean") chips.push(`toggle ${f.label}`);
      else if (f.type === "enum") chips.push(`${f.label} = ${f.options[(f.options.indexOf(v) + 1) % f.options.length]}`);
      else if (place && f.id === place.id) chips.push("go to ");
      else chips.push(`${f.label} = `);
    }
    chips.splice(10);
    chips.push("roll d20 vs 12 then ", "fact: ");
    for (const c of chips) box.append(el("button", { class: "lt-chip", type: "button", onclick: () => {
      const cur = input.value.trim();
      input.value = (cur ? cur.replace(/;?\s*$/, "; ") : "") + c;
      grow(); input.focus(); input.setSelectionRange(input.value.length, input.value.length);
    } }, c.trim().replace(/ then$/, " then …").replace(/^fact:$/, "fact: …").replace(/^go to$/, "go to …").replace(/=$/, "= …")));
  }

  /* ---------- preview, confirm, undo ---------- */
  function renderProposal() {
    prop.replaceChildren();
    prop.hidden = !proposal;
    root.classList.toggle("lt-previewing", !!proposal);
    if (!proposal) return;
    const p = proposal;
    if (!p.ok) {
      prop.append(el("p", { class: "lt-tk", text: "That turn can't happen yet" }),
        el("ul", { class: "lt-errs" }, ...p.errors.map((x) => el("li", { text: x }))),
        el("div", { class: "lt-acts" }, el("button", { class: "btn quiet small", type: "button", onclick: () => { proposal = null; renderProposal(); input.focus(); } }, "Change it")));
      return;
    }
    const none = !p.changes.length && !p.rolls.length && !p.factsAdded.length;
    prop.append(...[el("p", { class: "lt-tk", text: `Preview · turn ${world.turns + 1}` }),
      ...turnBody(p),
      none ? el("p", { class: "lt-fine", text: "Story only. No field changes." }) : null,
      el("div", { class: "lt-acts" },
        el("button", { class: "btn quiet small", type: "button", "data-act": "cancel" }, "Cancel"),
        el("button", { class: "btn lt-confirm", type: "button", "data-act": "confirm" }, "Confirm turn"))].filter(Boolean));   // native append would print "null"
  }
  function preview() {
    if (!world) return;
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    proposal = E.step(world, text);
    renderProposal();
    const b = prop.querySelector(".lt-confirm") || prop.querySelector("button");
    if (b) b.focus({ preventScroll: true });
    prop.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
  }
  /* Every write goes through one path: the Web Lock and revision ledger in store.saveSerial, one write at a time. */
  function serial(task) {
    if (busy) return Promise.resolve({ ok: false, code: "busy", error: "Still saving the last change." });
    busy = true; root.setAttribute("aria-busy", "true");
    return Promise.resolve().then(task).catch(() => ({ ok: false, code: "uncertain", error: "Something went wrong while saving. Reload before playing on." }))
      .finally(() => { busy = false; root.removeAttribute("aria-busy"); });
  }
  function apply(p) {
    if (busy) return Promise.resolve(null);
    const r = E.commit(world, world.rev, p);
    if (!r.ok) {
      if (r.code === "stale" || r.code === "duplicate") reloadWorld("This world changed somewhere else. It has been reloaded; preview the turn again.");
      failed = { error: r.error }; alertMsg(r.error); return Promise.resolve(null);
    }
    return save(r.world, world.rev).then((ok) => (ok ? r : null));
  }
  function save(next, expectedRev) {
    const base = world;
    return serial(() => (store ? store.saveSerial(next, expectedRev) : { ok: false, error: "This browser won't save here." })).then((s) => {
      if (s.code === "busy") return false;
      if (world !== base) return false; /* the world was switched or reloaded while this was saving */
      if (!s.ok) {
        if (s.code === "stale" || s.code === "lineage") {
          reloadWorld();
          failed = null;
          alertMsg(world ? `This world was saved in another tab, so that change wasn't added. It now shows revision ${world.rev}; preview it again.` : s.error);
          return false;
        }
        failed = { error: s.error, code: s.code };
        alertMsg(s.error, s.code === "write" || s.code === "full");
        renderSave();
        return false;
      }
      world = next; failed = null; alertMsg(null);
      return true;
    });
  }
  function confirmTurn() {
    if (!proposal || !proposal.ok || busy) return;
    const n = world.turns + 1;
    apply(proposal).then((r) => {
      if (!r) return;
      proposal = null; input.value = ""; grow();
      render();
      const last = chron.lastElementChild;
      if (last) { last.classList.add("lt-fresh"); last.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }
      say(`Turn ${n} saved.`);
      input.focus({ preventScroll: true });
    });
  }
  function doUndo() {
    if (!world || busy) return;
    const t = E.undoTarget(world);
    if (t.error) { say(t.error); return; }
    const r = E.undo(world, world.rev);
    if (!r.ok) { alertMsg(r.error); return; }
    save(r.world, world.rev).then((ok) => {
      if (!ok) return;
      proposal = null;
      render();
      say(t.entry.kind === "turn" ? `Undid turn ${t.entry.turn}. Saved as revision ${world.rev}.` : `Undid the hand edit. Saved as revision ${world.rev}.`);
    });
  }

  /* ---------- header, save state, alerts, live announcements ---------- */
  const live = el("p", { class: "lt-sr", "aria-live": "polite" });
  pane.append(live);
  function say(t) { live.textContent = ""; requestAnimationFrame(() => { live.textContent = t; }); }
  function alertMsg(t, retry) {
    alertBox.replaceChildren();
    alertBox.hidden = !t;
    if (!t) return;
    alertBox.append(el("span", { text: t }));
    if (retry && proposal && proposal.ok) alertBox.append(el("button", { class: "btn quiet small", type: "button", "data-act": "confirm" }, "Try again"));
  }
  function renderSave() {
    const s = $(".lt-save");
    if (!world) { s.textContent = ""; return; }
    s.className = "lt-save" + (failed ? " lt-bad" : "");
    s.textContent = failed ? `Not saved. Showing the last save, revision ${world.rev}.` : `Saved on this device · revision ${world.rev}`;
    s.dataset.rev = String(world.rev);
  }
  function renderHead() {
    $(".lt-kicker").textContent = world ? `Living Table · ${world.turns} turn${world.turns === 1 ? "" : "s"}` : "Living Table";
    $(".lt-title").textContent = world ? world.name : "";
    $(".lt-premise").textContent = world ? world.premise : "";
    const t = world ? E.undoTarget(world) : { error: "Nothing to undo yet." };
    const u = $(".lt-undo");
    u.disabled = !!t.error;
    u.textContent = t.error ? "Undo" : t.entry.kind === "turn" ? `Undo turn ${t.entry.turn}` : "Undo edit";
    u.title = t.error || "";
    renderSave();
  }

  function render() {
    const mode = creating || !world ? "create" : "play";
    root.dataset.mode = mode;
    $(".lt-create").hidden = mode !== "create";
    for (const s of [".lt-head", ".lt-chron", ".lt-compose"]) $(s).hidden = mode !== "play";
    if (mode === "create") renderCreate();
    renderHead(); renderChronicle(); renderInspector(); renderWorlds(); renderChips(); renderProposal();
    root.classList.toggle("lt-has-world", !!world);
  }

  /* ---------- opening, reloading, other tabs ---------- */
  function open(id) {
    const r = store.load(id);
    if (!r.ok) { alertMsg(r.error); return; }
    world = r.world; proposal = null; failed = null; creating = false; alertMsg(null);
    store.setActive(world.id);
    closeSheet(); render();
  }
  function reloadWorld(note) {
    if (!world || !store) return;
    const r = store.load(world.id);
    if (r.ok) { world = r.world; } else { world = null; }
    proposal = null;
    render();
    if (note) alertMsg(note);
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== E.KEY || !world) return;
    const r = store.load(world.id);
    if (!r.ok || r.world.rev !== world.rev) reloadWorld(proposal ? "This world changed in another tab. It has been reloaded; preview your turn again." : "This world changed in another tab and has been reloaded.");
    else renderWorlds();
  });

  /* Mythos's own Import (footer) writes prometheus.mythos.* in this tab and says so with pk:store. */
  window.addEventListener("pk:store", (e) => {
    const d = e.detail || {};
    if (d.pillar !== "mythos" || d.k !== "worlds") return;
    if (world) reloadWorld(proposal ? "The worlds were replaced by an import. Preview your turn again." : null);
    else { const l = store && store.list(); if (l && l.ok && l.worlds.length) open(l.worlds[l.worlds.length - 1].id); else renderWorlds(); }
  });

  /* ---------- the world sheet on a phone ---------- */
  const inspect = $(".lt-inspect"), scrim = $(".lt-scrim"), worldBtn = $(".lt-world-btn");
  function openSheet() {
    sheet = true; root.classList.add("lt-sheet"); document.body.classList.add("lt-sheet-open"); scrim.hidden = false;
    inspect.setAttribute("role", "dialog"); inspect.setAttribute("aria-modal", "true"); inspect.setAttribute("aria-label", "The world");
    worldBtn.setAttribute("aria-expanded", "true");
    inspect.focus();
  }
  function closeSheet() {
    if (!sheet) return;
    sheet = false; root.classList.remove("lt-sheet"); document.body.classList.remove("lt-sheet-open"); scrim.hidden = true;
    inspect.removeAttribute("role"); inspect.removeAttribute("aria-modal");
    worldBtn.setAttribute("aria-expanded", "false");
    worldBtn.focus({ preventScroll: true });
  }

  /* ---------- events ---------- */
  function grow() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; }
  input.addEventListener("input", grow);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); preview(); } });
  $(".lt-form").addEventListener("submit", (e) => { e.preventDefault(); preview(); });
  pane.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (sheet) { e.preventDefault(); closeSheet(); }
    else if (proposal) { e.preventDefault(); proposal = null; renderProposal(); input.focus(); }
  });
  pane.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || !pane.contains(b)) return;
    const act = b.dataset.act;
    if (act === "confirm") confirmTurn();
    else if (act === "cancel") { proposal = null; renderProposal(); input.focus(); }
    else if (act === "undo") doUndo();
    else if (act === "sheet") openSheet();
    else if (act === "close") closeSheet();
    else if (act === "new") { creating = true; proposal = null; closeSheet(); render(); const n = $(".lt-create input"); if (n) n.focus(); }
    else if (act === "export" && world) {
      const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(E.exportWorld(world), null, 1)], { type: "application/json" })), download: `mythos-world-${world.name.replace(/[^\w-]+/g, "-").slice(0, 40)}-rev${world.rev}.json` });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    } else if (act === "import") {
      const f = el("input", { type: "file", accept: "application/json" });
      f.onchange = () => {
        const file = f.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { alertMsg("That file is over 2 MB, so it wasn't opened."); return; }
        file.text().then((t) => {
          const r = E.importWorld(t);
          if (!r.ok) { alertMsg(r.error); return; }
          serial(() => store.saveSerial(r.world, 0)).then((s) => {
            if (!s.ok) { alertMsg(s.error); return; }
            open(r.world.id); say(`Imported ${r.world.name} as a new world.`);
          });
        });
      };
      f.click();
    } else if (act === "delete" && world) {
      if (!window.confirm(`Delete ${world.name} and its ${world.turns} turns from this device? Export it first if you want a copy.`)) return;
      const gone = world;
      serial(() => store.removeSerial(gone.id, gone.rev, E.digest(gone))).then((r) => {
        if (!r.ok) { alertMsg(r.error); return; }
        if (world !== gone) return;
        const next = store.list().worlds[0];
        world = null; closeSheet();
        if (next) open(next.id); else render();
      });
    }
  });
  $(".lt-addchar").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target, name = f.elements.name.value.trim();
    defineChange({ op: "addCharacter", name: f.elements.name.value, facts: f.elements.facts.value }).then((r) => {
      f.querySelector(".lt-err").textContent = r && r.ok ? "" : (r ? r.error : failed && failed.error) || "";
      if (r && r.ok) { say(`Added ${name}.`); f.reset(); }
    });
  });
  $(".lt-rename").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    defineChange({ op: "rename", name: f.elements.name.value, premise: f.elements.premise.value }, "Saved the name.").then((r) => {
      f.querySelector(".lt-err").textContent = r && r.ok ? "" : (r ? r.error : failed && failed.error) || "";
    });
  });
  window.matchMedia("(max-width: 899px)").addEventListener("change", () => { if (!narrow()) closeSheet(); });

  /* ---------- start: the active world, else the newest, else the blank-world form ---------- */
  (function start() {
    if (!store) { creating = true; render(); alertMsg("This browser won't keep worlds (storage is blocked)."); return; }
    const l = store.list();
    if (!l.ok) { creating = true; render(); alertMsg(l.error); return; }
    const id = store.active(), pick = l.worlds.find((w) => w.id === id) || l.worlds[l.worlds.length - 1];
    if (pick) { world = pick; render(); } else { creating = true; render(); }
  })();
  window.MYTHOS_TABLE = { get world() { return world; }, get proposal() { return proposal; }, render };
})();

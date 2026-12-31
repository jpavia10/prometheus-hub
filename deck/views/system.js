/* System: where the data lives and how it leaves. One deck file in and out, one file per capability, the home point, the sky,
   and the honest list of what is on the deck. Nothing here talks to a server. */
import { put, h, icon, toast, ask, download, pickFile, chip, bars, plural } from "../core/ui.js";
import { backupAll, previewRestore, restoreAll, readPhotoArchive, restoreIndexedDB, rollbackRestore } from "../core/reach.js";
import { today, addDays, fmtDay } from "../core/dates.js";
import { pillarStats, busMoneySales } from "../core/legacy.js";
import { PILLARS } from "../pillars.js";
import { focusStats } from "../models/time.js";
import { locationSheet, skySheet } from "./parts.js";
import * as wx from "../core/weather.js";
import { PILLAR_DOMAINS, domainOf } from "./orrery.js";
import { briefing } from "./picture.js";
import {
  CONTEXT_MODES,
  getSavedContextMode,
  setSavedContextMode,
  resolveContextMode,
  isCloakOn,
  toggleCloak,
  triageSignals,
  recommendByTime,
  inspectSystemHealth,
  clearQuarantine,
  loadTitanBridge,
} from "../core/intel.js";
import { TOWN_PLATES, getSavedPlatePin, setSavedPlatePin } from "../core/town-plates.js";

export function render(root, route, ctx) {
  const { store } = ctx; const p = store.get("profile"); const t = today(); const sky = ctx.sky();
  const bytes = (() => { try { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("prom.deck.")) n += k.length + (localStorage.getItem(k) || "").length; } return n; } catch (e) { return 0; } })();
  const name = h("input", { type: "text", value: p.name || "", maxlength: 30, placeholder: "How the deck greets you", onchange: (e) => store.update("profile", (x) => { x.name = e.target.value.trim(); }) });

  const hasRollback = (() => { try { return !!sessionStorage.getItem("prometheus.backup.rollback"); } catch (e) { return false; } })();

  put(root, 
    h("section.hero.small", h("p.kicker", "System"), h("h1.headline", "Briefing & Command")),
    briefing(ctx),   /* 2026-11-24: the briefing moved here from the home, which is now the town */
    intelligenceDeck(ctx, t),
    titanBridgePanel(),
    systemHealthPanel(ctx, t),
    h("p.kicker.sys-k", "Your data stays on this device"),
    countsPanel(store, t),
    stormTile(ctx, store.get("profile"), t),
    homesteadTile(t),
    commandAtlas(t),
    h("section.panel", h("header.panel-head", h("h2", "Everything on this device"), chip("all local pillars + argus idb")),
      h("p.quiet", "One integrity-checked Hub archive covering local pillar stores, shared buses, deck settings and Argus photo blobs. Titan and Midas remain separate protected applications; use their own backups. Older Hub files may contain protected keys; these are counted and skipped without writing them."),
      (() => { const S = (window.__deck && window.__deck.state) || {}, k = S.kept, sw = S.sweep;                                  // 2026-11-19: core/deadlines.js
        return h("p.quiet", { id: "keep-state" }, k === true ? "This browser has agreed to keep Prometheus's data (it is not cleared when the phone runs low on space). Clearing browsing data still wipes it: keep a backup."
          : k === false ? "This browser has not agreed to keep Prometheus's data yet: it may clear it when space runs low. Installing Prometheus to the home screen usually fixes that. Keep a backup."
          : "Storage protection: not reported by this browser. Keep a backup.", sw && sw.ran ? ` Pillars checked in the background today: ${sw.ran}, deadlines known: ${sw.after}.` : ""); })(),
      h("div.row", h("button.btn", { type: "button", id: "backup-all", onclick: async () => { const ph = await readPhotoArchive(); const name = (m) => m.caption || m.id || "untitled";
          if (ph.status === "unavailable" || ph.status === "partial") {
            const why = ph.status === "unavailable" ? `The Argus photo archive could not be read (${ph.error}). This backup would hold ${ph.rows.length ? `only the last saved copy of ${ph.rows.length} photo${ph.rows.length > 1 ? "s" : ""}` : "no photos"}.`
              : `${ph.missing.length} of ${ph.rows.length} Argus photos have no readable image (${ph.missing.slice(0, 3).map(name).join(", ")}${ph.missing.length > 3 ? ", …" : ""}); they would be saved as text only.`;
            if (!(await ask("Back up without every photo?", `${why} Everything else is complete. Cancel to keep looking (open Argus, or close other Prometheus tabs and try again).`, "Back up anyway"))) return toast("No backup saved.");
          }
          const b = backupAll({ "prometheus-argus/photos": ph.rows }, ph.status); try { localStorage.setItem("prom.deck.lastBackupAt", new Date().toISOString()); } catch (_) {} download(`prometheus-everything-${t}.json`, b);
          const miss = (b.idbCount || 0) - (b.idbBytes || 0);
          toast(`Saved ${b.count} stores and ${b.idbBytes || 0} Argus photo${b.idbBytes === 1 ? "" : "s"}${ph.status === "none" ? " (Argus holds none)" : ""}.${miss ? ` ${miss} saved as text only.` : ""}${ph.status === "unavailable" ? " The live photo archive was not readable." : ""}`); } }, icon("download", 18), "Back up everything"),
        h("button.btn.ghost", { type: "button", id: "restore-all", onclick: async () => { const f = await pickFile(); if (!f) return; let file, pr; try { file = JSON.parse(await f.text()); pr = previewRestore(file); } catch (e) { return toast(e.message || "That file could not be read."); }
          if (!pr.add.length && !pr.change.length && !pr.idbCount) return toast(pr.protectedSkipped ? `No Hub changes. ${pr.protectedSkipped} protected legacy keys skipped; use their owning apps.` : "Nothing to restore: this device already holds the same.");
          const ok = await ask("Restore from this backup?", `${pr.add.length} new, ${pr.change.length} changed stores (${pr.pillars.join(", ") || "deck"}), and ${pr.idbCount || 0} Argus photo blobs. ${pr.same.length} stores unchanged. External (${(pr.excludedExternal || []).join(", ")}) untouched. ${pr.protectedSkipped || 0} protected legacy keys skipped.`, "Restore");
          if (ok) { let r; try { r = restoreAll(file); } catch (e) { return toast("This browser would not save the backup (storage full or blocked). Nothing on this device was changed."); }
            const put = await restoreIndexedDB(file), lost = Math.max(0, (pr.idbCount || 0) - put);
            const ph = pr.idbCount ? (lost ? ` ${put} of ${pr.idbCount} Argus photos came back; ${lost} did not (the photo archive refused them or they were saved as text only).` : ` All ${put} Argus photos came back.`) : "";
            toast((r.rollbackSaved ? "Restored with rollback snapshot." : "Restored. This browser would not keep a rollback snapshot, so it cannot be undone.") + ph + " Reloading."); setTimeout(() => location.reload(), lost ? 4200 : r.rollbackSaved ? 600 : 1800); } } }, "Restore from a file"),
        hasRollback ? h("button.btn.ghost.small", { type: "button", id: "rollback-restore", onclick: () => { const n = rollbackRestore(); toast(`Rolled back ${n} stores. Reloading.`); setTimeout(() => location.reload(), 400); } }, "Rollback restore") : null)),
    window.HubAccess?.role === "owner" ? h("section.panel", { id: "lock-panel" },
      h("header.panel-head", h("h2", "Hub password"), chip("7 days")),
      h("p.quiet", "This browser remembers your password check for seven days. Use the city directory to share Kin or the Fort. This screen deters casual browsing. Published files remain public."),
      h("button.btn", { type: "button", onclick: window.HubAccess.lock }, icon("lock", 18), "Lock now")) : null,
    (() => { const L = window.PromLock; if (window.HubAccess && !L?.has()) return null; if (!L) return null; const on = L.has();
      return h("section.panel", { id: window.HubAccess ? "local-lock-panel" : "lock-panel" }, h("header.panel-head", h("h2", "Device passcode"), chip(on ? "on" : "off", on ? "" : "warn")),
        h("p.quiet", on ? "The deck asks for your passcode once per browser session. It keeps casual eyes out; it is not encryption." : "Lock the deck's front door on this device with a passcode. It keeps casual eyes out; it is not encryption."),
        h("div.row", on ? h("button.btn", { type: "button", onclick: () => L.lock() }, icon("lock", 18), "Lock now") : h("button.btn", { type: "button", onclick: () => L.setup() }, icon("lock", 18), "Set a passcode"),
          on ? h("button.btn.ghost", { type: "button", onclick: async () => { if (await ask("Turn the passcode off?", "The deck opens without a passcode on this device until you set one again.", "Turn off", "danger") && L.off()) { toast("Passcode off."); ctx.go("#/system"); } } }, "Turn off") : null)); })(),
    h("section.panel", h("header.panel-head", h("h2", "The opening"), chip("once a session")),
      h("p.quiet", "Gemini's intro plays the first time you open the hub in a session, then the town rises with the hour and the weather. Tap anywhere to skip it."),
      h("div.row", h("button.btn.ghost", { type: "button", id: "play-intro", onclick: () => { try { sessionStorage.setItem("prom.deck.replay", "1"); sessionStorage.removeItem("prom.deck.opened"); } catch (e) { /* storage blocked: nothing to replay from */ } location.hash = "#/"; } }, icon("play", 18), "Play the intro"))),
    h("section.panel", h("header.panel-head", h("h2", "The deck file"), p.demo ? chip("demo data", "warn") : p.seed ? chip(p.seed.label || "loaded") : chip("this device only")),
      h("p.quiet", "One file holds everything on the deck. Keep a copy in your Drive; load it on another device to pick up where you left off."),
      h("div.row", h("button.btn", { type: "button", onclick: () => { download(`prometheus-deck-${t}.json`, store.exportDeck()); toast("Deck file saved to your downloads."); } }, icon("download", 18), "Export the deck"),
        h("button.btn.ghost", { type: "button", onclick: () => ctx.loadSeedFile() }, icon("upload", 18), "Load a file")),
      store.canUndo() ? h("button.btn.ghost.small", { type: "button", onclick: () => { store.undoImport(); toast("Put back the way it was before the last load."); } }, "Undo the last load") : null),
    h("section.panel", h("header.panel-head", h("h2", "On the deck")),
      h("div.items", ctx.caps.map((c) => h("div.item.tone-" + (c.tone === "mint" ? "bill" : "deadline"), h("span.pip"), h("span.item-main", h("b", c.name), h("small", c.line || "")),
        h("span.item-tags", h("button.btn.ghost.small", { type: "button", "aria-label": `Export ${c.name}`, onclick: () => download(`prometheus-${c.id}-${t}.json`, store.exportSlice(c.id)) }, icon("download", 14), "Export"))))),
      h("p.quiet", "A capability appears here only when it is finished and proven. The rest of the plan, with a verdict for each, is on the ", h("a", { href: "./STATUS.md" }, "status page"), ".")),
    h("section.panel", h("header.panel-head", h("h2", "Home and sky"), chip("12 painted plates")),
      h("div.items",
        h("a.item", { href: "#", onclick: (e) => { e.preventDefault(); locationSheet(ctx); } }, icon("picture", 18), h("span.item-main", h("b", p.place ? p.place.label : "Set the home point"), h("small", p.place ? `${p.place.lat}, ${p.place.lon} · drives the storm watch and the sky` : "Turns on the storm watch and the live sky")), h("span.item-tags", icon("right", 16))),
        h("div.item", icon("cloud", 18), h("span.item-main", h("b", "Sky"), h("small", sky ? `Live, quality tier ${sky.tier()} of 3 (steps down by itself on a slow device)` : "Still gradient: this device has no WebGL, or motion is reduced")))),
      (() => {
        const selPlate = h("select", { id: "town-plate-select", value: getSavedPlatePin(), onchange: (e) => { const v = setSavedPlatePin(e.target.value); toast(v === "auto" ? "Living Town returned to Auto Live Sky." : `Living Town pinned to ${e.target.selectedOptions[0].textContent}.`); } },
          h("option", { value: "auto", selected: getSavedPlatePin() === "auto" }, "Auto Live Sky (Solar Altitude + Open-Meteo Weather)"),
          ...TOWN_PLATES.map((pl) => h("option", { value: pl.id, selected: getSavedPlatePin() === pl.id }, pl.label))
        );
        return h("label.field", h("span.field-label", "Living Town Sky & Weather Plate"), selPlate,
          h("div.row", { style: { marginTop: "8px" } }, h("a.btn.ghost.small", { href: "#/" }, "View Living Town →")));
      })(),
      h("label.field", h("span.field-label", "Name"), name)),
    p.demo ? h("section.panel", h("header.panel-head", h("h2", "Demo")), h("p.quiet", "Everything on the deck is invented sample data built around today's date."), h("div.row", h("button.btn.ghost.danger", { type: "button", onclick: () => ctx.leaveDemo() }, "Remove the sample data")))
      : h("section.panel", h("header.panel-head", h("h2", "Sample")), h("p.quiet", "See every instrument with invented data. It replaces what is on this device, so export first."), h("div.row", h("button.btn.ghost", { type: "button", id: "load-sample", onclick: async () => { if (store.pristine() || await ask("Load the sample?", "The sample deck replaces the data on this device. Export your deck first if you want it back.", "Load sample", "danger")) ctx.startDemo(); } }, icon("play", 16), "Load sample"))),
    h("section.panel", h("header.panel-head", h("h2", "Danger")),
      h("p.quiet", `${(bytes / 1024).toFixed(1)} KB of deck data on this device.`),
      h("div.row", h("button.btn.ghost.danger", { type: "button", onclick: async () => { if (await ask("Erase the deck on this device?", "Every event, plan and setting is removed from this browser. A deck file you exported is not touched.", "Erase", "danger")) { store.wipe(); toast("Erased."); ctx.go("#/"); } } }, icon("trash", 16), "Erase this device"))),
    h("footer.foot", h("span.quiet", `Prometheus deck · build ${ctx.build}`), h("a.link", { href: "https://jpavia10.github.io/titan-reliquary/", rel: "noopener" }, "Titan Reliquary")));
  void pickFile;
}

function readJson(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }

function countsPanel(store, t) {
  const eco = pillarStats(t);
  const total = Object.values(eco).reduce((s, x) => s + (x.records || 0), 0);
  const openDeadlines = (() => { try { return JSON.parse(localStorage.getItem("prometheus.bus.deadlines") || "[]").filter((r) => r && !r.done && r.source !== "kairos-fixed" && r.date >= t).length; } catch { return 0; } })();
  const sales30d = busMoneySales().rows.filter((r) => !r.date || r.date >= addDays(t, -30)).length;
  const active = PILLARS.filter((p) => !p.ext).length;
  const streak = focusStats(store.get("time"), t).streak || 0;
  const stat = (href, k, v, label) => h("a.eco-stat", { href, "aria-label": label || `${k} ${v}` }, h("span.eco-k", k), h("b.eco-v", v));
  return h("section.panel.eco-hud", { "aria-label": "Counts" },
    h("header.panel-head", h("h2", "Counts")),
    h("div.eco-grid",
      stat("#/system", "Active pillars", `${active} / ${PILLARS.length}`),
      stat("#/system", "Local records", String(total)),
      stat("#/time", "Open deadlines", String(openDeadlines)),
      stat("#/money", "Sales in 30 days", String(sales30d), `${sales30d} sales recorded on the money bus in 30 days`),
      stat("#/time/focus", "Focus streak", `${streak}d`)));
}

function stormTile(ctx, profile, t) {
  void t;
  const w = ctx.weather(); const alerts = (w && w.alerts) || [];
  if (w && w.now) {
    const d = wx.describe(w.now.code, w.now.isDay); const hrs = w.hours || [];
    return h("button.tile.sky", { type: "button", id: "sky-watch", onclick: () => skySheet(ctx), "aria-label": "Storm watch: open the full reading" },
      h("span.tile-head", h("span", "Storm watch")),
      h("span.tile-main", icon(d.icon, 30), h("span", h("b.num.big", Math.round(w.now.temp) + "°"), h("small", d.text))),
      h("span.tile-line" + (alerts.length ? ".warn" : ""), wx.headline(w)),
      bars(hrs.slice(0, 24).map((x) => x.pop || 0), { w: 150, h: 26, tone: alerts.length ? "ember" : "ice", max: 100 }),
      h("small.quiet", `gusts to ${Math.round(Math.max(0, ...hrs.map((x) => x.gust || 0)))} mph${w.stale ? " · last known reading" : profile.place ? " · " + profile.place.label : ""}`));
  }
  return h("button.tile.sky.invite", { type: "button", id: "sky-watch", onclick: () => (profile.place ? ctx.reloadWeather(true) : locationSheet(ctx)) },
    h("span.tile-head", h("span", "Storm watch"), h("small", profile.place ? "retry" : "on this device")),
    h("span.tile-main", icon("cloud", 30), h("span", h("b", profile.place ? "No reading yet" : "Set a location"), h("small", profile.place ? "The weather service did not answer. Tap to try again." : "Add a place. Nothing is saved until you do."))));
}

function homesteadTile(t) {
  const eco = pillarStats(t);
  const homeCount = (eco.hearth ? eco.hearth.records : 0) + (eco.aether ? eco.aether.records : 0) + (eco.garage ? eco.garage.records : 0) + (eco.bastion ? eco.bastion.records : 0);
  const odo = readJson("prometheus.garage.odometer", 0);
  const vehicle = readJson("prometheus.garage.vehicle", null);
  const vehicleName = vehicle && String(vehicle.name || "").trim();
  return h("a.tile.homestead", { href: "pillars/hearth/", "aria-label": "Homestead" },
    h("span.tile-head", h("span", "Homestead"), h("small", "Hearth · Aether · Garage")),
    h("span.tile-main", icon("house", 30), h("span", h("b.num.big", String(homeCount)), h("small", homeCount ? "logged assets and checks" : "nothing logged yet"))),
    h("span.tile-line", odo ? `${vehicleName || "Vehicle"} @ ${Number(odo).toLocaleString()} mi` : "Pass prep, power budget, and remodel phases."),
    h("small.quiet", "Open Hearth"));
}

function commandAtlas(t) {
  const ecoStats = pillarStats(t);
  let atlasDom = "all";
  const atlasCount = chip(`${PILLARS.length} / ${PILLARS.length}`);
  const atlasSearch = h("input.atlas-search", { type: "search", placeholder: "Filter pillars by name or domain", "aria-label": "Filter pillars" });
  const atlasGrid = h("div.atlas-grid");
  const domBtns = PILLAR_DOMAINS.map((d) => h("button.atlas-tab" + (d.id === "all" ? ".on" : ""), {
    type: "button",
    onclick: () => { atlasDom = d.id; domBtns.forEach((b, i) => b.classList.toggle("on", PILLAR_DOMAINS[i].id === d.id)); paint(); }
  }, d.short));
  const paint = () => {
    const q = atlasSearch.value.trim().toLowerCase();
    const list = PILLARS.filter((p) => {
      const dom = domainOf(p.id);
      if (atlasDom !== "all" && dom !== atlasDom) return false;
      if (!q) return true;
      return (p.name + " " + p.what + " " + dom + " " + p.id).toLowerCase().includes(q);
    });
    atlasCount.textContent = `${list.length} / ${PILLARS.length}`;
    atlasGrid.replaceChildren(...list.map((p) => {
      const dom = domainOf(p.id);
      const dMeta = PILLAR_DOMAINS.find((x) => x.id === dom);
      const st = ecoStats[p.id];
      const badgeText = p.ext ? "External site" : st && st.next ? `Next: ${fmtDay(st.next.date)}` : st && st.records ? plural(st.records, "entry", "entries") : "Ready";
      return h("a.atlas-card", { href: p.route, style: { "--p-hue": p.hue }, dataset: { pillar: p.id, domain: dom } },
        h("span.atlas-ico", icon(p.icon, 20)),
        h("span.atlas-body",
          h("span.atlas-top", h("b", p.name), h("span.atlas-dom", dMeta ? dMeta.short : dom)),
          h("span.atlas-what", p.what),
          h("span.atlas-foot", h("small", badgeText), h("small.atlas-go", p.ext ? "Open external" : "Enter"))));
    }));
  };
  atlasSearch.addEventListener("input", paint);
  paint();
  return h("section.panel.atlas-panel", { id: "pillar-atlas", "aria-label": "Pillars" },
    h("header.panel-head", h("h2", "Pillars"), atlasCount),
    h("div.atlas-toolbar", atlasSearch, h("div.atlas-tabs", { role: "group", "aria-label": "Domains" }, ...domBtns)),
    atlasGrid);
}

function intelligenceDeck(ctx, t) {
  let savedMode = getSavedContextMode();
  let timeBudget = 15;
  const host = h("section.panel.intel-panel", { id: "intel-deck", "aria-label": "Ecosystem Intelligence" });

  const paint = () => {
    const resolved = resolveContextMode({ savedMode, weather: ctx.weather(), todayIso: t });
    const modeMeta = CONTEXT_MODES.find((m) => m.id === resolved.active) || CONTEXT_MODES[1];
    const tri = triageSignals({ todayIso: t, weather: ctx.weather(), contextMode: resolved.active });
    const recs = recommendByTime(tri.signals, timeBudget, resolved.active);

    const modeTabs = h("div.atlas-tabs.intel-modes", { role: "group", "aria-label": "Context mode" },
      ...CONTEXT_MODES.map((m) => h("button.atlas-tab" + (savedMode === m.id ? ".on" : ""), {
        type: "button",
        onclick: () => { savedMode = setSavedContextMode(m.id); paint(); },
      }, m.label)));

    const timeTabs = h("div.atlas-tabs.intel-times", { role: "group", "aria-label": "Available time" },
      ...[15, 30, 60].map((mins) => h("button.atlas-tab" + (timeBudget === mins ? ".on" : ""), {
        type: "button",
        onclick: () => { timeBudget = mins; paint(); },
      }, mins === 60 ? "60+ min" : `${mins} min`)));

    const recRows = recs.map((r) => h("a.item.intel-rec", { href: r.href, rel: r.href.startsWith("http") ? "noopener" : null },
      h("span.pip"),
      h("span.item-main",
        h("b", r.what),
        h("small", `${r.why} · Next: ${r.nextStep}`),
        h("small.intel-ev", `Source: ${r.evidence}`)),
      h("span.item-tags", chip(r.reasonBadge || `~${r.minutes}m`))));

    const activeSignals = tri.signals.filter((s) => s.tier !== "completed").slice(0, 6);
    const sigRows = activeSignals.map((s) => h("details.intel-sig.tier-" + s.tier,
      h("summary",
        h("span.intel-tier", s.tier.toUpperCase()),
        h("b", s.what),
        h("small", s.when)),
      h("div.intel-sig-body",
        h("p", h("b", "Why it matters: "), s.why),
        h("p", h("b", "Evidence: "), s.evidence),
        h("p", h("b", "Next step: "), s.nextStep, " · ", h("a.link", { href: s.href }, `Open ${s.pillar}`)))));

    host.replaceChildren(
      h("header.panel-head",
        h("h2", "Context & Next Best Action"),
        chip(savedMode === "auto" ? `Auto → ${modeMeta.label}` : modeMeta.label)),
      h("p.quiet", `${modeMeta.desc} (${resolved.reason}.)`),
      modeTabs,
      h("div.intel-fit-head",
        h("span.field-label", "What fits my window right now"),
        timeTabs),
      h("div.items", ...recRows),
      h("div.intel-triage-head",
        h("span.field-label", `Signal triage (${tri.counts.critical} critical · ${tri.counts.action} action · ${tri.counts.upcoming} upcoming)`),
        tri.suppressedNoise ? h("small.quiet", `${tri.suppressedNoise} low-value/far items suppressed`) : null),
      sigRows.length ? h("div.intel-sigs", ...sigRows) : h("p.quiet", "Zero open cross-pillar alerts right now.")
    );
  };

  paint();
  return host;
}

function titanBridgePanel() {
  const box = h("section.panel.titan-bridge", { id: "titan-bridge", "aria-label": "Titan Reliquary Collection Intelligence" },
    h("header.panel-head", h("h2", "Titan Reliquary · Live Bridge"), chip("external origin")),
    h("p.quiet", "Loading verified numismatic collection metrics…"));

  loadTitanBridge().then((d) => {
    if (!d || !d.metrics) {
      box.replaceChildren(
        h("header.panel-head", h("h2", "Titan Reliquary · Live Bridge"), chip("offline")),
        h("p.quiet", "Titan snapshot unavailable. Open Titan Reliquary directly."),
        h("div.row", h("a.btn.ghost", { href: "https://jpavia10.github.io/titan-reliquary/", rel: "noopener" }, "Open Titan Reliquary")));
      return;
    }
    const m = d.metrics, v = d.valuation || {};
    const stat = (k, val) => h("div.eco-stat", h("span.eco-k", k), h("b.eco-v.num", String(val)));
    box.replaceChildren(
      h("header.panel-head", h("h2", "Titan Reliquary · Collection Pulse"), chip(`${m.provenancePct}% cited`)),
      h("p.quiet", v.note || "Verified numismatic archive metrics reconciled from specimen records, albums, and bullion lots."),
      h("div.eco-grid",
        stat("Specimens", `${m.specimens} (${m.countries} nations)`),
        stat("Album slots", `${m.filledSlots} / ${m.totalSlots}`),
        stat("Live photos", `${m.livePhotos} (${m.photographedSpecimens} coins)`),
        stat("Reshoot / STAGING", `${m.missingOrReshoot} / ${m.driveStagingReady} queued`),
        stat("Facts cited", `${m.factsCited} / ${m.factsTotal}`)),
      h("div.items", ...(d.topActions || []).map((a) => h("a.item", { href: a.href, rel: "noopener" },
        h("span.pip"),
        h("span.item-main", h("b", a.label), h("small", "Titan Reliquary")),
        h("span.item-tags", icon("right", 16))))),
      h("div.row",
        h("a.btn", { href: "https://jpavia10.github.io/titan-reliquary/", rel: "noopener" }, "Enter 3D Hall"),
        h("a.btn.ghost", { href: "https://jpavia10.github.io/titan-reliquary/#exhibitions", rel: "noopener" }, "Digital Exhibitions"),
        h("a.btn.ghost", { href: "https://jpavia10.github.io/titan-reliquary/#audit", rel: "noopener" }, "Provenance Audit"))
    );
  });
  return box;
}

function systemHealthPanel(ctx, t) {
  const host = h("section.panel.health-panel", { id: "system-health", "aria-label": "System Health and Privacy Cloak" });
  const paint = () => {
    const deckState = (window.__deck && window.__deck.state) || {};
    const hl = inspectSystemHealth({ todayIso: t, deckState });
    const cloak = isCloakOn();
    const tone = hl.status === "degraded" ? "warn" : "";
    host.replaceChildren(
      h("header.panel-head",
        h("h2", "System Health & Privacy Cloak"),
        chip(hl.status === "healthy" ? "nominal" : hl.status === "attention" ? "backup due" : "quarantine active", tone)),
      h("p.quiet", hl.notes.join(" · ")),
      h("div.eco-grid",
        h("div.eco-stat", h("span.eco-k", "Local stores"), h("b.eco-v", `${hl.keyCount} (${hl.kbUsed} KB)`)),
        h("div.eco-stat", h("span.eco-k", "Quarantined"), h("b.eco-v", String(hl.quarantineCount))),
        h("div.eco-stat", h("span.eco-k", "Last full backup"), h("b.eco-v", hl.backupAgeDays == null ? "Never" : hl.backupAgeDays === 0 ? "Today" : `${hl.backupAgeDays}d ago`)),
        h("div.eco-stat", h("span.eco-k", "Offline worker"), h("b.eco-v", hl.swActive ? "Active" : "Standby")),
        h("div.eco-stat", h("span.eco-k", "Privacy Cloak"), h("b.eco-v", cloak ? "On (blurred)" : "Off"))),
      hl.quarantineCount ? h("div.items", ...hl.quarantine.slice(0, 5).map((q) => h("div.item",
        h("span.pip"),
        h("span.item-main", h("b", q.key), h("small", `${q.reason} · ${q.bytes} bytes preserved (${String(q.at || "").slice(0, 16)})`))))) : null,
      h("div.row",
        h("button.btn.ghost", {
          type: "button",
          id: "toggle-cloak",
          onclick: () => { const on = toggleCloak(); toast(on ? "Privacy Cloak on (Ctrl+Shift+X)" : "Privacy Cloak off"); paint(); },
        }, cloak ? "Disable Privacy Cloak" : "Enable Privacy Cloak (Ctrl+Shift+X)"),
        hl.quarantineCount ? h("button.btn.ghost", {
          type: "button",
          onclick: () => { download(`prometheus-quarantine-${t}.json`, hl.quarantine); toast("Exported quarantined payloads."); },
        }, "Export quarantine") : null,
        hl.quarantineCount ? h("button.btn.ghost.small", {
          type: "button",
          onclick: async () => { if (await ask("Clear quarantine log?", "Export first if you still need the raw malformed strings.", "Clear")) { clearQuarantine(); paint(); } },
        }, "Clear quarantine") : null)
    );
  };
  paint();
  return host;
}

import {
  PAGE_SIZE,
  EXPECTED_FORT_TOTAL,
  FORT_ART_BASE,
  GEMINI_ART_BASE,
  CATEGORIES,
  CATEGORY_LABELS,
  buildFortPlates,
  buildGeminiArtwork,
  buildTitanCoins,
  TITAN_INDEX_URL,
  extractFilterOptions,
  filterCatalog,
  formatFootprint,
  plateRef,
  plateIdFromHash,
} from "./catalog-core.mjs";

const $ = (id) => document.getElementById(id);
const el = (tag, value, cls) => {
  const n = document.createElement(tag);
  if (value !== undefined && value !== null) n.textContent = String(value);
  if (cls) n.className = cls;
  return n;
};

const dialog = $("plate-dialog");
let allPlates = [];
let fortSummary = null;
let manifestMeta = null;
let page = 0;
let selectedId = null;
let returnFocus = null;

function currentFilters() {
  return {
    source: $("source").value || "fort",
    category: $("category").value,
    buildingType: $("building-type").value,
    level: $("level").value,
    query: $("search").value,
    page,
  };
}

function populateSelect(id, options, defaultLabel) {
  const select = $(id);
  const old = select.value;
  select.replaceChildren(new Option(defaultLabel, ""));
  for (const opt of options) {
    select.add(new Option(opt.label, opt.value));
  }
  if ([...select.options].some((o) => o.value === old)) select.value = old;
}

function syncDynamicFilters(source) {
  const { buildingTypes, levels } = extractFilterOptions(allPlates, source);
  populateSelect("building-type", buildingTypes, "All building types");
  populateSelect(
    "level",
    levels.map((lv) => ({ value: String(lv), label: `Level ${lv}` })),
    "All levels"
  );
  const isFort = source === "fort";
  $("building-type").disabled = !isFort;
  $("level").disabled = !isFort;
  $("category").disabled = false;
  $("search").disabled = false;
}

function renderSummaryStrip(result, source) {
  const strip = $("count-strip");
  strip.replaceChildren();
  if (source === "titan") {
    strip.append(
      el("span", `Titan coin photos: ${result.categoryCounts.total}`, "pill accent"),
      el("span", `Coins: ${result.categoryCounts.coin || 0}`, "pill")
    );
    return;
  }
  const c = result.categoryCounts;
  const totalLabel =
    source === "fort" && fortSummary
      ? `Total: ${c.total} / ${EXPECTED_FORT_TOTAL} ${fortSummary.reconciled ? "reconciled" : "mismatch"}`
      : `Total: ${c.total} sheets`;
  strip.append(
    el("span", totalLabel, "pill accent"),
    el("span", `Building: ${c.building}`, "pill"),
    el("span", `Goods: ${c.goods}`, "pill"),
    el("span", `Unit: ${c.unit}`, "pill"),
    el("span", `World: ${c.world}`, "pill")
  );
  if (source === "fort" && fortSummary) {
    strip.append(el("span", `Missing: ${fortSummary.counts.manifestMissing}`, "pill"));
  }
}

function draw() {
  const f = currentFilters();
  const grid = $("catalog-grid");
  const titanNote = $("titan-boundary");
  const nav = $("catalog-pages");
  grid.replaceChildren();

  titanNote.hidden = f.source !== "titan";
  nav.hidden = false;

  const result = filterCatalog(allPlates, f);
  page = result.page;
  renderSummaryStrip(result, f.source);

  $("prev").disabled = page === 0;
  $("next").disabled = page >= result.pages - 1;
  $("page-label").textContent = `Page ${page + 1} of ${result.pages}`;

  const noun = f.source === "fort" ? "plates" : f.source === "titan" ? "coin photos" : "sheets";
  $("catalog-status").textContent =
    `${result.total} matching ${noun} · ${result.sourceTotal} total in ${f.source === "fort" ? "Fort" : f.source === "titan" ? "Titan Reliquary" : "Gemini artwork"}` +
    (f.source === "fort" && manifestMeta?.stamp ? ` · manifest ${manifestMeta.stamp}` : "");

  if (!result.items.length) {
    grid.append(el("p", "No plates match these filters. Clear a filter or broaden your search.", "note"));
    return;
  }

  const frag = document.createDocumentFragment();
  for (const plate of result.items) {
    const btn = el("button", undefined, "tile");
    btn.type = "button";
    btn.dataset.plateId = plate.id;

    const thumb = el("span", undefined, "thumb");
    const img = el("img");
    img.src = plate.artUrl;
    img.alt = plate.name;
    img.loading = "lazy";
    img.decoding = "async";
    if (plate.width && plate.height) {
      img.width = plate.width;
      img.height = plate.height;
    }
    img.onerror = () => {
      thumb.textContent = "Plate unavailable";
    };
    thumb.append(img);

    const cap = el("span", undefined, "caption");
    const badgeRow = el("span", undefined, "badges");
    badgeRow.append(el("span", CATEGORY_LABELS[plate.category] || plate.category, "badge"));
    if (plate.level !== null) badgeRow.append(el("span", `Lv ${plate.level}`, "badge gold"));

    cap.append(
      badgeRow,
      el("strong", plate.name),
      el("small", [plate.group, plate.manifestCategory].filter(Boolean).join(" · "))
    );
    btn.append(thumb, cap);
    btn.onclick = () => openPlate(plate.id);
    frag.append(btn);
  }
  grid.append(frag);
}

function activeFlagsList(flags) {
  if (!flags || typeof flags !== "object") return null;
  const active = Object.entries(flags)
    .filter(([, v]) => Boolean(v))
    .map(([k]) => k);
  return active.length ? active.join(", ") : "None";
}

function openPlate(id) {
  const plate = allPlates.find((p) => p.id === id);
  if (!plate) return;
  selectedId = id;
  returnFocus = document.activeElement;

  $("plate-title").textContent = plate.name;
  $("plate-eyebrow").textContent = `${plate.sourceLabel} · ${CATEGORY_LABELS[plate.category] || plate.category}`;
  $("plate-purpose").textContent = plate.purpose || "";

  const preview = $("plate-preview");
  preview.replaceChildren();
  const img = el("img");
  img.src = plate.artUrl;
  img.alt = plate.name;
  img.decoding = "async";
  if (plate.width && plate.height) {
    img.width = plate.width;
    img.height = plate.height;
  }
  preview.append(img);

  const dl = $("plate-meta");
  dl.replaceChildren();
  const rows = [
    ["Plate ID", plate.id],
    ["Reference", plateRef(plate.id)],
    ["Project / Source", plate.sourceLabel],
    ["Catalog Category", CATEGORY_LABELS[plate.category] || plate.category],
    ["Manifest Subtype", plate.manifestCategory],
    ["Group", plate.group || "Not recorded"],
    ["Building Type", plate.buildingType ? `${plate.buildingTypeLabel} (${plate.buildingType})` : "—"],
    ["Level", plate.level !== null ? `Level ${plate.level}${plate.maxLevel ? ` of ${plate.maxLevel}` : ""}` : "—"],
    ["Dimensions", plate.width && plate.height ? `${plate.width} × ${plate.height} px (SVG/WebP)` : "Packed WebP sheet"],
    ["Art Path", plate.source === "titan" ? plate.artPath : `pillars/mythos/fort/${plate.artPath}`],
    ["Art Status", plate.artStatus],
  ];
  if (plate.kind === "level-plate") {
    rows.push(
      ["Footprint", formatFootprint(plate.footprint)],
      ["3D Model Entry", plate.hasModel ? "Yes" : "No"],
      ["Interior Layout", plate.hasInterior ? "Yes" : "No"],
      ["Flags", activeFlagsList(plate.flags)]
    );
  }
  if (plate.sheetEntries?.length) {
    rows.push(["Sheet Illustrations", plate.sheetEntries.join(", ")]);
  }
  for (const [k, v] of rows) {
    dl.append(el("dt", k), el("dd", v || "—"));
  }

  $("plate-status").textContent = "";
  if (!dialog.open) dialog.showModal();
  $("plate-close").focus();
  if (plateIdFromHash(location.hash) !== id) {
    history.replaceState(null, "", `${location.pathname}${location.search}#plate=${encodeURIComponent(id)}`);
  }
}

function closePlate({ keepHash = false } = {}) {
  const prevId = selectedId;
  const focus = returnFocus;
  selectedId = null;
  returnFocus = null;
  if (!keepHash && prevId && plateIdFromHash(location.hash) === prevId) {
    history.replaceState(null, "", location.pathname + location.search);
  }
  if (dialog.open) dialog.close();
  if (focus?.isConnected && focus !== document.body && focus !== $("plate-close")) {
    focus.focus();
  }
}

dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  closePlate();
});
dialog.addEventListener("close", () => {
  if (!dialog.open && selectedId !== null) closePlate();
});
$("plate-close").onclick = () => closePlate();
$("plate-copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("plate-status").textContent = "Plate link copied.";
  } catch {
    $("plate-status").textContent = "Clipboard unavailable. Copy the URL from the address bar.";
  }
};

$("source").addEventListener("change", () => {
  const src = $("source").value || "fort";
  $("category").value = "";
  $("building-type").value = "";
  $("level").value = "";
  syncDynamicFilters(src);
  page = 0;
  draw();
});

for (const id of ["category", "building-type", "level", "search"]) {
  $(id).addEventListener(id === "search" ? "input" : "change", () => {
    page = 0;
    draw();
  });
}

$("reset-filters").onclick = () => {
  $("source").value = "fort";
  $("category").value = "";
  $("building-type").value = "";
  $("level").value = "";
  $("search").value = "";
  syncDynamicFilters("fort");
  page = 0;
  draw();
};

$("prev").onclick = () => {
  page = Math.max(0, page - 1);
  draw();
  $("catalog-grid").scrollIntoView({ block: "start", behavior: "instant" });
};
$("next").onclick = () => {
  page++;
  draw();
  $("catalog-grid").scrollIntoView({ block: "start", behavior: "instant" });
};

window.addEventListener("hashchange", () => {
  const id = plateIdFromHash(location.hash);
  if (id) openPlate(id);
  else if (dialog.open) closePlate({ keepHash: true });
});

async function boot() {
  $("catalog-status").textContent = "Loading Fort 512-plate manifest…";
  try {
    const [fortRes, geminiRes, titanRes] = await Promise.all([
      fetch(`${FORT_ART_BASE}art/detail-art-manifest.json`),
      fetch(`${GEMINI_ART_BASE}index.json`).catch(() => null),
      fetch(TITAN_INDEX_URL).catch(() => null),
    ]);
    if (!fortRes.ok) throw new Error(`Fort manifest returned HTTP ${fortRes.status}`);
    const manifest = await fortRes.json();
    manifestMeta = { stamp: manifest.stamp, generatedAt: manifest.generatedAt };
    fortSummary = buildFortPlates(manifest, FORT_ART_BASE);

    let geminiSheets = [];
    if (geminiRes && geminiRes.ok) {
      const geminiIndex = await geminiRes.json();
      geminiSheets = buildGeminiArtwork(geminiIndex, GEMINI_ART_BASE);
    }

    let titanCoins = [];
    if (titanRes && titanRes.ok) titanCoins = buildTitanCoins(await titanRes.json());
    allPlates = [...fortSummary.plates, ...geminiSheets, ...titanCoins];
    const wanted=new URLSearchParams(location.search).get("source");
    if(["fort","gemini","titan"].includes(wanted))$("source").value=wanted;
    syncDynamicFilters($("source").value||"fort");
    draw();

    const initialId = plateIdFromHash(location.hash);
    if (initialId) openPlate(initialId);
  } catch (err) {
    $("catalog-status").textContent = `Could not load asset catalog: ${err.message}`;
  }
}

window.__argusCatalogMetrics = () => ({
  totalLoaded: allPlates.length,
  fortTotal: fortSummary?.counts?.total ?? 0,
  titanTotal: allPlates.filter((p) => p.source === "titan").length,
  reconciled: Boolean(fortSummary?.reconciled),
  counts: fortSummary?.counts ?? null,
  renderedTiles: document.querySelectorAll("#catalog-grid .tile").length,
  pageSize: PAGE_SIZE,
});

boot();

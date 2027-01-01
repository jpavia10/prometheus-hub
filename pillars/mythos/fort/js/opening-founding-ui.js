/* Phone-first (390px) UI renderer for Section 3 Hybrid Camp Founding &
   Core Law 9 Legacy Save Archive Notice.
   Pure string/model rendering so it is verifiable headlessly and mountable
   directly into the Fort mobile HUD without breaking existing panels. */

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderFoundingOverlayHTML(controller, candidateSite = null) {
  const sum = controller.summary();
  const site = candidateSite || sum.selectedSite;
  const phaseLabel = {
    convoy_arriving: "Refugee Convoy Arriving",
    site_selection: "Choose Camp Clearing",
    wagons_pathing: "Wagons Moving to Clearing",
    unloading_and_building: `Unloading & Building Camp (${sum.campBuildPct}%)`,
    camp_complete: "Camp Founded — Ready for Lumber Camp",
  }[sum.phase] || sum.phase;

  const siteBlock = site
    ? `<div class="fort-founding-site ${site.valid ? "is-valid" : "is-invalid"}">
        <div class="fort-founding-site-head">
          <span>Site (${site.x}, ${site.y})</span>
          <span class="fort-badge">${site.valid ? "Valid Clearing" : "Blocked"}</span>
        </div>
        ${
          site.valid
            ? `<ul class="fort-advantages">${site.advantages.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>
               <div class="fort-preview-meta">Footprint 3×3 · Staging 2×2 · ${site.wagonBays.length} wagon bays · ${site.flatClearTiles} clear tiles</div>`
            : `<ul class="fort-reasons">${site.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`
        }
      </div>`
    : "";

  const wagonRows = controller.wagons
    .map((w) => {
      const items = Object.entries(w.manifest)
        .filter(([, q]) => q > 0)
        .map(([k, q]) => `${q} ${k}`)
        .join(", ");
      return `<li><strong>${esc(w.label)}</strong> (${esc(w.state)}): ${esc(items || "Unloaded")}</li>`;
    })
    .join("");

  return `<section class="fort-founding-card" data-phase="${esc(sum.phase)}" aria-label="Refugee Camp Founding">
  <header class="fort-founding-head">
    <h3>${esc(phaseLabel)}</h3>
    <span class="fort-pop-pill">${sum.startingPopulation} refugees · ${sum.wagonCount} wagons</span>
  </header>
  <p class="fort-peoples">Peoples traveling together: ${esc(sum.peoplesPresent.join(", "))}</p>
  ${siteBlock}
  <ul class="fort-wagon-list">${wagonRows}</ul>
  ${
    sum.phase === "unloading_and_building"
      ? `<div class="fort-progress-bar" role="progressbar" aria-valuenow="${sum.campBuildPct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${sum.campBuildPct}%"></span></div>`
      : ""
  }
</section>`;
}

export function renderLegacyArchiveNoticeHTML(notice) {
  return `<section class="fort-legacy-archive-card" data-archive-id="${esc(notice.archiveId)}" role="dialog" aria-label="${esc(notice.title)}">
  <h3>${esc(notice.title)}</h3>
  <p>${esc(notice.body)}</p>
  <div class="fort-legacy-actions">
    ${notice.actions.map((a) => `<button type="button" data-action="${esc(a)}">${esc(a.replace(/_/g, " "))}</button>`).join("")}
  </div>
</section>`;
}

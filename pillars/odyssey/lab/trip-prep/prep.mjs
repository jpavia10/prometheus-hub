import { travelPrep } from "../../../../kit/travel-prep.mjs";

const picker = document.querySelector("#trip");
const summary = document.querySelector("#summary");
const groups = document.querySelector("#groups");
const headings = {
  obligation: "During your trip",
  vehicle: "Vehicle service",
  gear: "Gear expiry",
  supply: "Supplies",
  home: "Away mode",
};
const dates = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dateLabel = (day) => dates.format(new Date(day + "T00:00:00Z"));

function todayHere() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

function read(key) {
  return JSON.parse(localStorage.getItem(key));
}

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function recordLink(item) {
  const resolved = PRec.resolve(item.ref);
  if (!resolved.found || !resolved.route) throw new Error("Record unavailable");
  const link = document.createElement("a");
  link.href =
    "../../../../" +
    resolved.route +
    "#rec=" +
    encodeURIComponent(resolved.ref);
  const title = element("strong", item.title || "Untitled record");
  const state = element("span", item.status.replaceAll("-", " "));
  state.className = "state";
  if (["overdue", "expired"].includes(item.status))
    state.classList.add("urgent");
  const origin = resolved.pillar[0].toUpperCase() + resolved.pillar.slice(1);
  link.append(
    title,
    state,
    element("small", item.why),
    element(
      "em",
      [item.due && dateLabel(item.due), origin + " ↗"]
        .filter(Boolean)
        .join(" · "),
    ),
  );
  return link;
}

function showTrip(ref, today) {
  const result = travelPrep(ref, { read, resolve: PRec.resolve, today });
  if (!result.trip) {
    summary.textContent =
      "Trip unavailable. Check its dates in Odyssey or choose another trip.";
    return;
  }
  const { from, to } = result.window;
  const count = result.items.length;
  const label = count
    ? count + (count === 1 ? " record" : " records")
    : "Nothing to prepare";
  const list = document.createDocumentFragment();
  const sections = new Map();
  for (const item of result.items) {
    if (!sections.has(item.kind)) {
      const section = document.createElement("section");
      section.append(element("h2", headings[item.kind] || item.kind));
      sections.set(item.kind, section);
      list.append(section);
    }
    sections.get(item.kind).append(recordLink(item));
  }
  summary.textContent = dateLabel(from) + " – " + dateLabel(to) + " · " + label;
  groups.append(list);
}

function render() {
  groups.replaceChildren();
  picker.replaceChildren();
  picker.disabled = true;
  try {
    const today = todayHere();
    const rows = read("prometheus.odyssey.trips") ?? [];
    if (!Array.isArray(rows)) throw new Error("Invalid trips");
    const trips = rows
      .filter((t) => t && t.id != null && String(t.id))
      .sort((a, b) => {
        const pastA = a.end < today,
          pastB = b.end < today;
        if (pastA !== pastB) return pastA ? 1 : -1;
        return (
          String(a.start).localeCompare(String(b.start)) * (pastA ? -1 : 1)
        );
      });
    if (!trips.length) {
      picker.add(new Option("No trips", ""));
      summary.textContent =
        "Nothing to prepare. Add a trip in Odyssey on this device.";
      return;
    }
    for (const trip of trips) {
      const ref = PRec.ref("odyssey", "trip", trip.id);
      const name = PRec.resolve(ref).title || "Untitled trip";
      picker.add(
        new Option([name, trip.start].filter(Boolean).join(" · "), ref),
      );
    }
    picker.disabled = false;
    const requested = new URLSearchParams(location.hash.slice(1)).get("trip");
    if (requested) picker.value = requested;
    if (!picker.value) {
      summary.textContent =
        "This trip is no longer available. Choose another trip.";
      return;
    }
    showTrip(picker.value, today);
  } catch {
    groups.replaceChildren();
    summary.textContent =
      "Preparation unavailable. Check browser storage and the source records.";
  }
}

picker.addEventListener("change", () => {
  location.hash = new URLSearchParams({ trip: picker.value }).toString();
});
window.addEventListener("hashchange", render);
window.addEventListener("pageshow", render);
window.addEventListener("storage", render);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) render();
});
